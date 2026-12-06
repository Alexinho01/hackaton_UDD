import type { Alerta, Paciente, SignosVitales } from '../../src/types.js'

// Negaciones como "no tiene dolor de pecho" se descartan con una ventana corta antes de la palabra.
export const negado = (t: string, i: number) => /\b(?:no|sin|niega)\b[^.]{0,20}$/.test(t.slice(0, i))

const afirmado = (t: string, re: RegExp) => {
  const m = re.exec(t)
  return !!m && !negado(t, m.index)
}

const EMBARAZO = /embarazad|embarazo|gestante|gestaci[oó]n/
const SEMANAS = /(\d{1,2})\s+semanas/
const SENALES_EMBARAZO: [string, RegExp][] = [
  ['dolor de cabeza', /dolor de cabeza|cefalea/],
  ['visión alterada', /visi[oó]n borrosa|lucecitas|ve (?:luces|manchas|borroso)/],
  ['vómitos', /v[oó]mito|vomit/],
  ['dolor en la boca del estómago', /dolor (?:en )?(?:la )?boca del est[oó]mago|epigastr/],
  ['convulsión', /convulsi/],
]
const DOLOR_TORACICO = /dolor (?:de|en el|en mi) pecho|dolor tor[aá]cico|opresi[oó]n (?:en|de) (?:el|mi)? ?pecho|presi[oó]n en el pecho/

// `texto` va en minúsculas y pasado por normalizar(); las reglas de síntomas leen de ahí.
export function evaluarReglas(signos: SignosVitales, paciente: Paciente, texto = ''): Alerta[] {
  const { paSistolica: sis, paDiastolica: dia, satO2, fc, temperatura: temp, glicemia } = signos
  const { edad } = paciente
  const alertas: Alerta[] = []
  const regla = (senal: string, razon: string, severidad: Alerta['severidad']) =>
    alertas.push({ senal, razon, severidad, fuente: 'regla' })

  const pa = `${sis ?? '?'}/${dia ?? '?'}`
  if ((sis ?? 0) >= 180 || (dia ?? 0) >= 110) {
    regla('Presión muy alta', `${pa} en paciente de ${edad} años`, 'roja')
  } else if ((sis ?? 0) >= 160 || (dia ?? 0) >= 100) {
    regla(
      'Presión alta',
      edad > 75 ? `${pa} en paciente de ${edad} años; sobre 75 años se trata como urgente` : `${pa} en paciente de ${edad} años`,
      edad > 75 ? 'roja' : 'amarilla',
    )
  }

  if (satO2 !== undefined && satO2 < 92) {
    regla('Saturación baja', `SatO2 ${satO2}% en paciente de ${edad} años`, 'roja')
  }

  if (fc !== undefined && (fc > 120 || fc < 50)) {
    regla(fc > 120 ? 'Pulso muy acelerado' : 'Pulso muy lento', `FC ${fc} lpm en paciente de ${edad} años`, 'roja')
  }

  if (temp !== undefined && temp >= 39) {
    const riesgo = edad < 5 || edad > 65
    regla('Fiebre alta', `${temp} °C en paciente de ${edad} años`, riesgo ? 'roja' : 'amarilla')
  }

  if (glicemia !== undefined && (glicemia > 300 || glicemia < 70)) {
    regla(glicemia > 300 ? 'Glicemia muy alta' : 'Glicemia baja', `${glicemia} mg/dL en paciente de ${edad} años`, 'roja')
  }

  const semanas = embarazoEnSemanas(texto, paciente)
  if (semanas !== null && semanas >= 20) {
    const presion = (sis ?? 0) >= 140 || (dia ?? 0) >= 90
    const sintomas = SENALES_EMBARAZO.filter(([, re]) => afirmado(texto, re)).map(([nombre]) => nombre)
    if (presion || sintomas.length) {
      const embarazo = semanas === Infinity ? 'Embarazo sin semanas indicadas' : `Embarazo de ${semanas} semanas`
      const hallazgos = [...(presion ? [`presión ${pa}`] : []), ...sintomas]
      const lista = hallazgos.length > 1 ? `${hallazgos.slice(0, -1).join(', ')} y ${hallazgos.at(-1)}` : hallazgos[0]
      regla(
        'Posible preeclampsia: derivar a urgencia',
        `${embarazo} con ${lista}. Es una señal de alarma en el embarazo`,
        'roja',
      )
    }
  }

  if (afirmado(texto, DOLOR_TORACICO)) {
    regla('Dolor de pecho', `Dolor u opresión en el pecho en paciente de ${edad} años. Puede ser una urgencia del corazón`, 'roja')
  }

  return alertas
}

// null = no está embarazada; Infinity = embarazada sin semanas conocidas (se trata como ≥20).
function embarazoEnSemanas(texto: string, paciente: Paciente): number | null {
  const m = EMBARAZO.exec(texto)
  if (m) return negado(texto, m.index) ? null : Number(SEMANAS.exec(texto)?.[1] ?? Infinity)
  const previo = paciente.antecedentes.join(' ').toLowerCase()
  if (!EMBARAZO.test(previo)) return null
  return Number(SEMANAS.exec(previo)?.[1] ?? Infinity)
}

// La IA tiene prohibido repetir lo que cubren los umbrales (ver prompt en ficha-ia.ts);
// esto solo descarta el caso en que igual repita una alerta con el mismo nombre.
export function combinarAlertas(reglas: Alerta[], ia: Alerta[]): Alerta[] {
  const nombres = new Set(reglas.map((a) => a.senal.trim().toLowerCase()))
  return [...reglas, ...ia.filter((a) => !nombres.has(a.senal.trim().toLowerCase()))]
}
