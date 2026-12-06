import type { Alerta, Ficha, Paciente } from '../../src/types.ts'
import { generarFicha, normalizar } from './ficha-local.ts'
import { combinarAlertas } from './reglas.ts'

// Sin las variables IA_* la demo igual muestra alertas de ambas fuentes.
// shortcut: dos patrones fijos en vez de IA; se reemplaza al configurar la key.
function alertaIa(ficha: Ficha, paciente: Paciente): Alerta | undefined {
  const { sintomas, signos } = ficha
  const presionElevada = (signos.paSistolica ?? 0) >= 140 || (signos.paDiastolica ?? 0) >= 90
  if (sintomas.includes('mareo') && presionElevada && paciente.edad > 65) {
    return {
      senal: 'Mareo con presión elevada',
      razon: `Mareo con PA ${signos.paSistolica}/${signos.paDiastolica} en paciente de ${paciente.edad} años: riesgo de caída`,
      severidad: 'amarilla',
      fuente: 'ia',
    }
  }
  const dias = Number(normalizar(ficha.transcripcion.toLowerCase()).match(/fiebre[^.]{0,30}?(\d+)\s*d[ií]as/)?.[1])
  if (dias >= 3 && paciente.edad < 15) {
    return {
      senal: 'Fiebre persistente',
      razon: `Fiebre hace ${dias} días en niño de ${paciente.edad} años`,
      severidad: 'amarilla',
      fuente: 'ia',
    }
  }
}

export async function generarFichaSimulada(paciente: Paciente, transcripcion: string): Promise<Ficha> {
  const ficha = generarFicha(paciente, transcripcion)
  await new Promise((r) => setTimeout(r, 1200))
  const extra = alertaIa(ficha, paciente)
  if (extra) ficha.alertas = combinarAlertas(ficha.alertas, [extra])
  return ficha
}
