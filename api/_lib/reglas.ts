import type { Alerta, Paciente, SignosVitales } from '../../src/types.ts'

export function evaluarReglas(signos: SignosVitales, paciente: Paciente): Alerta[] {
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

  return alertas
}

const TEMAS = [/presi[oó]n|\bpa\b|hipertens/, /saturaci|sato2|ox[ií]geno/, /pulso|\bfc\b|taquicardia|bradicardia|frecuencia card/, /fiebre|febril|temperatura/, /glicemia|glucosa|az[uú]car/]
const tema = (a: Alerta) => TEMAS.findIndex((re) => re.test(`${a.senal} ${a.razon}`.toLowerCase()))

// Si la IA y una regla hablan del mismo signo, gana la regla: su umbral es fijo y auditable.
export function combinarAlertas(reglas: Alerta[], ia: Alerta[]): Alerta[] {
  const cubiertos = new Set(reglas.map(tema))
  return [...reglas, ...ia.filter((a) => tema(a) < 0 || !cubiertos.has(tema(a)))]
}
