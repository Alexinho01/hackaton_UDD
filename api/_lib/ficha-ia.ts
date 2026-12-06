import { zodResponseFormat } from 'openai/helpers/zod'
import { z } from 'zod'
import redSalud from '../../data/red-salud.json' with { type: 'json' }
import type { Ficha, Paciente, SignosVitales } from '../../src/types.js'
import { ESPECIALIDAD, normalizar } from './ficha-local.js'
import { getClient, modelo } from './ia.js'
import { indicacionesPaciente } from './indicaciones.js'
import { combinarAlertas, evaluarReglas } from './reglas.js'

const num = z.number().nullable()

const Extraccion = z.object({
  motivoConsulta: z.string(),
  sintomas: z.array(z.string()),
  signos: z.object({
    paSistolica: num,
    paDiastolica: num,
    fc: num,
    fr: num,
    temperatura: num,
    satO2: num,
    glicemia: num,
  }),
  medicamentosActuales: z.array(z.string()),
  alertas: z.array(z.object({ senal: z.string(), razon: z.string(), severidad: z.enum(['roja', 'amarilla']) })),
  sugerencia: z.object({
    derivar: z.boolean(),
    prioridad: z.enum(['alta', 'media', 'baja']),
    especialidad: z.string(),
    justificacion: z.string(),
  }),
  indicacionesPaciente: z.string(),
})

const SYSTEM = `Eres un asistente para el TENS de una posta rural en Chile. Recibes la transcripción dictada de una atención y los datos del paciente, y armas la ficha clínica.

Reglas:
- Extrae solo lo que el TENS dijo. Si un signo vital no se mencionó, déjalo en null. No inventes valores, síntomas ni medicamentos.
- Los medicamentos actuales son los que el TENS menciona o los del paciente que siguen vigentes; no agregues otros.
- Marca señales de alarma (roja = riesgo inmediato, amarilla = vigilar o derivar sin urgencia) con una razón breve que cite el dato y el contexto del paciente (edad, antecedentes).
- Un sistema de reglas ya alerta por umbrales de signos vitales aislados (presión, saturación, pulso, temperatura, glicemia). No repitas esas alertas. Marca solo lo que esas reglas no ven: combinaciones de signos con síntomas, duración del cuadro, antecedentes, medicamentos o alergias. Si no hay nada que agregar, deja la lista vacía.
- Sugiere si derivar, con prioridad (alta, media o baja) y especialidad. Si no corresponde derivar, la especialidad es "Sin derivación".
- Nunca diagnostiques ni recetes. Habla de señales y sugerencias, no de enfermedades confirmadas ni de dosis.
- Español de Chile, lenguaje clínico simple y frases cortas.
- indicacionesPaciente es el mensaje final al paciente, tipo WhatsApp, español chileno simple y cercano, 3 a 5 frases: qué sigue haciendo con sus medicamentos actuales, cuándo volver a control y qué señales lo hacen volver antes o ir a urgencia según el motivo (diabetes: glicemia, sed, visión; fiebre: no baja, decaimiento, dificultad para respirar; presión: dolor de pecho, mareo fuerte). Incluye el teléfono de la posta. No diagnostiques ni recetes nada nuevo. Si derivar es true, solo avisa que lo derivamos y que siga las indicaciones del TENS. Si el paciente tiene menos de 15 años, dirígete al adulto responsable por su nombre y habla del niño en tercera persona.
- La justificación termina siempre con "Sugerencia: decide el TENS."`

const sinNulos = (s: Record<string, number | null>): SignosVitales =>
  Object.fromEntries(Object.entries(s).filter(([, v]) => v !== null)) as SignosVitales

export async function generarFichaIA(paciente: Paciente, transcripcion: string): Promise<Ficha> {
  const res = await getClient().chat.completions.create({
    model: modelo(),
    response_format: zodResponseFormat(Extraccion, 'ficha'),
    messages: [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `Paciente: ${paciente.edad} años, sexo ${paciente.sexo}.
Antecedentes: ${paciente.antecedentes.join(', ') || 'ninguno'}.
Medicamentos: ${paciente.medicamentos.join(', ') || 'ninguno'}.
Alergias: ${paciente.alergias.join(', ') || 'ninguna'}.
Nombre: ${paciente.nombre}. Adulto responsable: ${paciente.contactoFamiliar.nombre} (${paciente.contactoFamiliar.relacion}).
Teléfono de la posta: ${redSalud.posta.telefono}.

Transcripción de la atención:
${transcripcion}`,
      },
    ],
  }, { timeout: 10_000, maxRetries: 0 })
  const eleccion = res.choices[0]
  if (eleccion?.finish_reason === 'content_filter') throw new Error('La IA rechazó la solicitud')
  const e = Extraccion.parse(JSON.parse(eleccion?.message.content ?? ''))

  const signos = sinNulos(e.signos)
  const reglas = evaluarReglas(signos, paciente, normalizar(transcripcion.toLowerCase()))
  const alertas = combinarAlertas(reglas, e.alertas.map((a) => ({ ...a, fuente: 'ia' as const })))
  const sugerencia = reglas.some((a) => a.severidad === 'roja')
    ? { ...e.sugerencia, derivar: true, prioridad: 'alta' as const }
    : e.sugerencia
  const clinica = reglas.find((a) => /preeclampsia|Dolor de pecho/.test(a.senal))
  if (clinica) sugerencia.especialidad = ESPECIALIDAD.find(([re]) => re.test(clinica.senal))![1](paciente)
  if (sugerencia.prioridad === 'alta' || alertas.some((a) => a.severidad === 'roja')) sugerencia.derivar = true

  const ficha: Ficha = {
    pacienteId: paciente.id,
    transcripcion,
    motivoConsulta: e.motivoConsulta,
    sintomas: e.sintomas,
    signos,
    medicamentosActuales: e.medicamentosActuales,
    alertas,
    sugerencia,
    indicacionesPaciente: e.indicacionesPaciente.trim(),
  }
  if (!ficha.indicacionesPaciente) ficha.indicacionesPaciente = indicacionesPaciente(ficha, paciente)
  return ficha
}
