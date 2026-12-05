import type { Ficha, Paciente, Prioridad, SignosVitales } from '../../src/types.ts'
import { evaluarReglas } from './reglas.ts'

const num = (t: string, re: RegExp) => {
  const m = t.match(re)
  return m ? Number(m[1].replace(',', '.')) : undefined
}

function extraerSignos(t: string): SignosVitales {
  const pa = t.match(/(?:presi[oó]n(?: arterial)?|\bpa\b)\D{0,15}?(\d{2,3})\s*(?:con|sobre|y|\/|-)?\s*(\d{2,3})/)
  return {
    paSistolica: pa ? Number(pa[1]) : undefined,
    paDiastolica: pa ? Number(pa[2]) : undefined,
    satO2: num(t, /(?:saturaci[oó]n|\bsat\b)\D{0,15}?(\d{2,3})/),
    fc: num(t, /(?:pulso|\bfc\b|frecuencia card[ií]aca)\D{0,15}?(\d{2,3})/),
    fr: num(t, /(?:frecuencia respiratoria|\bfr\b)\D{0,15}?(\d{2})/),
    temperatura: num(t, /(?:temperatura|temp|t°)\D{0,15}?(\d{2}(?:[.,]\d)?)/),
    glicemia: num(t, /(?:glicemia|glucosa|hemoglucotest|hgt)\D{0,15}?(\d{2,3})/),
  }
}

const SINTOMAS: [RegExp, string][] = [
  [/mareo|mareado|vértigo/, 'mareo'],
  [/dolor de cabeza|cefalea/, 'dolor de cabeza'],
  [/fiebre|febril/, 'fiebre'],
  [/\btos\b/, 'tos'],
  [/dolor (?:de|en el) pecho|dolor tor[aá]cico/, 'dolor de pecho'],
  [/dificultad (?:para|al) respirar|le falta el aire|se ahoga/, 'dificultad para respirar'],
  [/decaído|decaimiento|decaída/, 'decaimiento'],
  [/vómito|vomitó|vomitando/, 'vómitos'],
  [/diarrea/, 'diarrea'],
  [/dolor de guata|dolor abdominal/, 'dolor abdominal'],
]

// Negaciones como "no tiene dolor de pecho" se descartan con una ventana corta antes de la palabra.
const negado = (t: string, i: number) => /\b(?:no|sin|niega)\b[^.]{0,20}$/.test(t.slice(0, i))

const ESPECIALIDAD: [RegExp, (p: Paciente) => string][] = [
  [/Saturación|Pulso/, () => 'Urgencia'],
  [/Fiebre/, (p) => (p.edad < 15 ? 'Pediatría' : 'Medicina interna')],
  [/Presión|Glicemia/, () => 'Medicina interna'],
]

export function generarFicha(paciente: Paciente, transcripcion: string): Ficha {
  const t = transcripcion.toLowerCase()
  const signos = extraerSignos(t)
  const sintomas = SINTOMAS.filter(([re]) => {
    const m = re.exec(t)
    return m && !negado(t, m.index)
  }).map(([, s]) => s)
  const control = t.match(/control de ([\p{L}]+)/u)?.[1]
  const motivoConsulta = sintomas.length
    ? `Consulta por ${sintomas.join(', ')}`
    : control
      ? `Control de ${control}`
      : 'Consulta general'

  const alertas = evaluarReglas(signos, paciente)
  const principal = alertas.find((a) => a.severidad === 'roja') ?? alertas[0]
  const prioridad: Prioridad = !principal ? 'baja' : principal.severidad === 'roja' ? 'alta' : 'media'
  const especialidad = principal
    ? (ESPECIALIDAD.find(([re]) => re.test(principal.senal))?.[1](paciente) ?? 'Medicina interna')
    : 'Sin derivación'
  const justificacion = principal
    ? `${principal.senal}: ${principal.razon}. Sugerencia: decide el TENS.`
    : 'Sin señales de alarma en los signos dictados. Sugerencia: decide el TENS.'

  return {
    pacienteId: paciente.id,
    transcripcion,
    motivoConsulta,
    sintomas,
    signos,
    medicamentosActuales: paciente.medicamentos,
    alertas,
    sugerencia: { derivar: !!principal, prioridad, especialidad, justificacion },
  }
}
