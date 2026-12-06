// Uso: npx tsx api/_lib/probar-casos.ts
import { readFileSync } from 'node:fs'
import type { Paciente } from '../../src/types.js'
import { casosPrueba } from './casos-prueba.js'
import { armarFicha } from './ficha-ia.js'
import { generarFicha } from './ficha-local.js'

const pacientes: Paciente[] = JSON.parse(readFileSync(new URL('../../data/pacientes.json', import.meta.url), 'utf8'))
let fallas = 0
for (const c of casosPrueba) {
  const paciente = pacientes.find((p) => p.id === c.pacienteId)!
  const textos = [c.transcripcion, ...c.variantes]
  textos.forEach((texto, i) => {
    const { signos, sugerencia, indicacionesPaciente, alertas } = generarFicha(paciente, texto)
    const hay = (n: string) => alertas.some((a) => a.senal.startsWith(n))
    const ok =
      Object.entries(signos).every(([k, v]) => v === (c.esperado.signos as Record<string, number | undefined>)[k]) &&
      sugerencia.derivar === c.esperado.derivar &&
      sugerencia.prioridad === c.esperado.prioridad &&
      (c.esperado.senales ?? []).every(hay) &&
      !(c.esperado.sinSenales ?? []).some(hay) &&
      indicacionesPaciente.trim() !== '' &&
      (c.pacienteId !== 'tomas-pena' || indicacionesPaciente.startsWith('Hola Daniela'))
    if (!ok) {
      fallas++
      console.log('  obtenido', JSON.stringify(signos), sugerencia.derivar, sugerencia.prioridad)
    }
    if (i === 0) console.log(indicacionesPaciente)
    console.log(`${ok ? 'PASA ' : 'FALLA'} ${c.pacienteId} ${i === 0 ? 'original' : `variante ${i}`}`)
  })
}
// Ruta IA sin red: se simula la respuesta del modelo y se prueba el post-proceso.
const camila = pacientes.find((p) => p.id === 'camila-herrera')
if (camila) {
  const e = {
    motivoConsulta: 'Dolor de cabeza',
    sintomas: ['dolor de cabeza', 'vómitos'],
    signos: { paSistolica: 148, paDiastolica: 92, fc: null, fr: null, temperatura: null, satO2: null, glicemia: null },
    medicamentosActuales: [],
    alertas: [
      { senal: 'roja', razon: 'Dolor de cabeza fuerte con vómitos en embarazo', severidad: 'roja' as const },
      { senal: '', razon: '', severidad: 'amarilla' as const },
      { senal: 'Posible preeclampsia: derivar a urgencia', razon: 'repetida', severidad: 'roja' as const },
    ],
    sugerencia: { derivar: false, prioridad: 'baja' as const, especialidad: 'Sin derivación', justificacion: 'x' },
    indicacionesPaciente: '  ',
  }
  const f = armarFicha(camila, 'Embarazada de 28 semanas, dolor de cabeza fuerte, vómitos, PA 148/92', e)
  const titulos = f.alertas.map((a) => a.senal)
  const okIA =
    titulos.length === 2 &&
    titulos.every((t) => !['roja', 'amarilla', 'verde', ''].includes(t)) &&
    f.alertas[0].fuente === 'regla' &&
    f.indicacionesPaciente.startsWith('Hola') &&
    f.sugerencia.derivar
  console.log(f.alertas.map((a) => `${a.senal} | ${a.razon}`).join('\n'))
  console.log(`${okIA ? 'PASA ' : 'FALLA'} ruta IA simulada`)
  if (!okIA) fallas++
}
process.exit(fallas ? 1 : 0)
