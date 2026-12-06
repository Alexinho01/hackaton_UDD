import { zodResponseFormat } from 'openai/helpers/zod'
import { z } from 'zod'
import redSalud from '../../data/red-salud.json' with { type: 'json' }
import type { Ficha, Paciente, SignosVitales } from '../../src/types.js'
import { ESPECIALIDAD, normalizar, sugerir } from './ficha-local.js'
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
  alertas: z.array(
    z.object({
      senal: z.string().describe('Título corto de lo observado, 2 a 6 palabras, ej. "Dolor de pecho con EPOC". Nunca un diagnóstico ni la severidad'),
      razon: z.string(),
      severidad: z.enum(['roja', 'amarilla']),
    }),
  ),
  sugerencia: z.object({
    derivar: z.boolean(),
    prioridad: z.enum(['alta', 'media', 'baja']),
    especialidad: z.string(),
    justificacion: z.string(),
  }),
  indicacionesPaciente: z.string(),
})

const SYSTEM = `Eres un asistente para el equipo de salud de un centro de atención primaria en Chile. Recibes la transcripción dictada de una atención y los datos del paciente, y armas la ficha clínica.

Reglas:
- Extrae solo lo que el profesional dijo. Si un signo vital no se mencionó, déjalo en null. No inventes valores, síntomas ni medicamentos.
- Los medicamentos actuales son los que el profesional menciona o los del paciente que siguen vigentes; no agregues otros.
- En alertas van tus sugerencias para el médico, no diagnósticos (roja = sugerir evaluación inmediata, amarilla = sugerir vigilar o evaluar sin urgencia). senal es un título corto de 2 a 6 palabras que describe lo observado, nunca una enfermedad ni "posible X" (bien: "Dolor de pecho con EPOC"; mal: "Posible infarto", "Sospecha de neumonía"). razon cita los datos y el contexto del paciente y termina con lo que se sugiere evaluar, empezando con "Sugerimos evaluar". La severidad va solo en el campo severidad; nunca pongas "roja" ni "amarilla" en senal.
- Un sistema de reglas ya alerta por umbrales de signos vitales aislados (presión, saturación, pulso, temperatura, glicemia), preeclampsia en embarazo y dolor de pecho. No repitas esas alertas. Marca solo lo que esas reglas no ven: combinaciones de signos con síntomas, duración del cuadro, antecedentes, medicamentos o alergias. Si no hay nada que agregar, deja la lista vacía.
- Sugiere si derivar, con prioridad (alta, media o baja) y especialidad. Si no corresponde derivar, la especialidad es "Sin derivación".
- La justificación la lee el profesional: 1 o 2 frases clínicas que citen los datos del paciente. Nunca menciones reglas, umbrales, el sistema ni lo que otros ya cubren.
- Nunca diagnostiques ni recetes. Habla de señales y sugerencias, no de enfermedades confirmadas ni de dosis.
- Español de Chile, lenguaje clínico simple y frases cortas.
- indicacionesPaciente es el mensaje final al paciente, tipo WhatsApp: español chileno simple, trato de "usted" (nunca "tú"), 3 a 5 frases. Empieza con "Hola" y el primer nombre. Nunca menciones al profesional ni términos internos (ficha, alertas, reglas, prioridad). Nunca diagnostiques ni recetes nada nuevo.
  - Si derivar es false: qué sigue haciendo con sus medicamentos actuales, pedir hora de control en el centro de salud (usa su nombre) y qué señales lo hacen volver antes o ir a urgencia según el motivo (diabetes: glicemia, sed, visión; fiebre: no baja, decaimiento, dificultad para respirar; presión: dolor de pecho, mareo fuerte).
  - Si derivar es true: avisa que lo derivamos para que lo vea un médico y que por este mismo chat le llegan la hora y el lugar. No des más indicaciones clínicas.
  - Cierra con el nombre y el teléfono del centro de salud. Si el paciente tiene menos de 15 años, dirígete al adulto responsable por su nombre y habla del niño en tercera persona.
  - Ejemplo (derivar true): "Hola Camila. La derivamos para que la vea un médico. Por este mismo chat le enviamos la hora y el lugar. Cualquier duda, llame a Posta Rural Las Palmas al +56 2 2835 0140." (ajusta el género al paciente)
- La justificación termina siempre con "Sugerencia: decide el equipo de salud."`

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
Centro de salud: ${redSalud.posta.nombre}, teléfono ${redSalud.posta.telefono}.

Transcripción de la atención:
${transcripcion}`,
      },
    ],
  }, { timeout: 15_000, maxRetries: 0 })
  const eleccion = res.choices[0]
  if (eleccion?.finish_reason === 'content_filter') throw new Error('La IA rechazó la solicitud')
  return armarFicha(paciente, transcripcion, Extraccion.parse(JSON.parse(eleccion?.message.content ?? '')))
}

const SEVERIDADES = ['roja', 'amarilla', 'verde']

// Si el modelo pone la severidad (o nada) en el título, se usa el comienzo de la razón.
const limpiarAlertas = (alertas: z.infer<typeof Extraccion>['alertas']) =>
  alertas.flatMap((a) => {
    const senal = a.senal.trim()
    if (senal && !SEVERIDADES.includes(senal.toLowerCase())) return [{ ...a, senal }]
    const titulo = a.razon.trim().split(/\s+/).slice(0, 6).join(' ')
    return titulo ? [{ ...a, senal: titulo }] : []
  })

export function armarFicha(paciente: Paciente, transcripcion: string, e: z.infer<typeof Extraccion>): Ficha {
  const signos = sinNulos(e.signos)
  const reglas = evaluarReglas(signos, paciente, normalizar(transcripcion.toLowerCase()))
  const alertas = combinarAlertas(reglas, limpiarAlertas(e.alertas).map((a) => ({ ...a, fuente: 'ia' as const })))
  const sugerencia = reglas.some((a) => a.severidad === 'roja')
    ? { ...e.sugerencia, derivar: true, prioridad: 'alta' as const }
    : e.sugerencia
  const clinica = reglas.find((a) => /preeclampsia|Dolor de pecho/.test(a.senal))
  if (clinica) sugerencia.especialidad = ESPECIALIDAD.find(([re]) => re.test(clinica.senal))![1](paciente)
  if (sugerencia.prioridad === 'alta' || alertas.some((a) => a.severidad === 'roja')) sugerencia.derivar = true
  if (sugerencia.derivar && /^sin derivaci/i.test(sugerencia.especialidad.trim())) sugerencia.especialidad = alertas.length ? sugerir(alertas, paciente).especialidad : 'Medicina interna'
  if (!/decide el equipo de salud\.?$/i.test(sugerencia.justificacion.trim())) sugerencia.justificacion = `${sugerencia.justificacion.trim()} Sugerencia: decide el equipo de salud.`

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
