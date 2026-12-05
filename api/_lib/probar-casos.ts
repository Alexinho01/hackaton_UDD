// Uso: npx tsx api/_lib/probar-casos.ts
import { readFileSync } from 'node:fs'
import type { Paciente } from '../../src/types.ts'
import { casosPrueba } from './casos-prueba.ts'
import { generarFicha } from './ficha-local.ts'

const pacientes: Paciente[] = JSON.parse(readFileSync(new URL('../../data/pacientes.json', import.meta.url), 'utf8'))
let fallas = 0
for (const c of casosPrueba) {
  const paciente = pacientes.find((p) => p.id === c.pacienteId)!
  const textos = [c.transcripcion, ...c.variantes]
  textos.forEach((texto, i) => {
    const { signos, sugerencia, indicacionesPaciente } = generarFicha(paciente, texto)
    const ok =
      Object.entries(signos).every(([k, v]) => v === (c.esperado.signos as Record<string, number | undefined>)[k]) &&
      sugerencia.derivar === c.esperado.derivar &&
      sugerencia.prioridad === c.esperado.prioridad &&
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
process.exit(fallas ? 1 : 0)
