import type { Alerta, Ficha, Paciente, Prioridad, SignosVitales } from '../../src/types.js'
import { indicacionesPaciente } from './indicaciones.js'
import { evaluarReglas, negado } from './reglas.js'

const num = (t: string, re: RegExp) => {
  const m = t.match(re)
  return m ? Number(m[1].replace(',', '.')) : undefined
}

const PALABRAS: Record<string, number> = {}
const PEQUENOS = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'
PEQUENOS.split(' ').forEach((w, i) => (PALABRAS[w] = i))
'treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ').forEach((w, i) => (PALABRAS[w] = (i + 3) * 10))
PALABRAS.cien = PALABRAS.ciento = 100
const UNIDAD = Object.keys(PALABRAS).join('|')
const NUMERO_EN_PALABRAS = new RegExp(`(?<!\\p{L})(?:${UNIDAD})(?:\\s+(?:y\\s+)?(?:${UNIDAD}))*(?!\\p{L})`, 'gu')

// Web Speech en es-CL mezcla dígitos y palabras: unifica a "39.2", "178" y "temperatura 39".
// shortcut: solo suma palabras hasta 199, sin "doscientos"; basta para signos vitales.
export function normalizar(t: string): string {
  return t
    .replace(NUMERO_EN_PALABRAS, (m) => String(m.split(/\s+(?:y\s+)?/).reduce((a, w) => a + PALABRAS[w], 0)))
    .replace(/(\d) (?:coma|punto) (\d)/g, '$1.$2')
    .replace(/(\d{2})(?:[ ,.](\d))? (?:grados )?de temperatura/g, (_, e, d) => `temperatura ${e}${d ? '.' + d : ''}`)
}

function extraerSignos(t: string): SignosVitales {
  const pa = t.match(/(?:presi[oó]n(?: arterial)?|\bpa\b)\D{0,15}?(\d{2,3})\s*(?:con|sobre|y|\/|-)?\s*(\d{2,3})/)
  return {
    paSistolica: pa ? Number(pa[1]) : undefined,
    paDiastolica: pa ? Number(pa[2]) : undefined,
    satO2: num(t, /(?:satur\w*|\bsat\b)\D{0,15}?(\d{2,3})/),
    fc: num(t, /(?:pulso|\bfc\b|frecuencia card[ií]aca)\D{0,15}?(\d{2,3})/),
    fr: num(t, /(?:frecuencia respiratoria|\bfr\b)\D{0,15}?(\d{2})/),
    temperatura: num(t, /(?:temperatura|temp|t°)\D{0,15}?(\d{2}(?:[.,]\d)?)/),
    glicemia: num(t, /(?:glicemia|glucosa|hemogluco\w*|hgt)\D{0,15}?(\d{2,3})/),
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

export const ESPECIALIDAD: [RegExp, (p: Paciente) => string][] = [
  [/preeclampsia/, () => 'Ginecología y obstetricia'],
  [/Saturación|Pulso|Dolor de pecho/, () => 'Urgencia'],
  [/Fiebre/, (p) => (p.edad < 15 ? 'Pediatría' : 'Medicina interna')],
  [/Presión|Glicemia/, () => 'Medicina interna'],
]

export function sugerir(alertas: Alerta[], paciente: Paciente): Ficha['sugerencia'] {
  const principal = alertas.find((a) => a.severidad === 'roja') ?? alertas[0]
  const prioridad: Prioridad = !principal ? 'baja' : principal.severidad === 'roja' ? 'alta' : 'media'
  const especialidad = principal
    ? (ESPECIALIDAD.find(([re]) => re.test(principal.senal))?.[1](paciente) ?? 'Medicina interna')
    : 'Sin derivación'
  const justificacion = principal
    ? `${principal.senal}: ${principal.razon}. Sugerencia: decide el equipo de salud.`
    : 'Sin señales de alarma en los signos registrados. Sugerencia: decide el equipo de salud.'
  return { derivar: !!principal, prioridad, especialidad, justificacion }
}

export function generarFicha(paciente: Paciente, transcripcion: string): Ficha {
  const t = normalizar(transcripcion.toLowerCase())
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

  const alertas = evaluarReglas(signos, paciente, t)
  const sugerencia = sugerir(alertas, paciente)

  const ficha: Ficha = {
    pacienteId: paciente.id,
    transcripcion,
    motivoConsulta,
    sintomas,
    signos,
    medicamentosActuales: paciente.medicamentos,
    alertas,
    sugerencia,
    indicacionesPaciente: '',
  }
  ficha.indicacionesPaciente = indicacionesPaciente(ficha, paciente)
  return ficha
}
