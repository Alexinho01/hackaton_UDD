import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Ficha, Paciente } from '../src/types.js'
import { ejecutarAgente } from './_lib/agente.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { ficha, paciente } = (req.body ?? {}) as { ficha?: Ficha; paciente?: Paciente }
  if (!ficha?.sugerencia || !paciente?.contactoFamiliar) return res.status(400).json({ error: 'Faltan ficha o paciente' })
  if (!['alta', 'media', 'baja'].includes(ficha.sugerencia.prioridad) || typeof paciente.nombre !== 'string' || !Array.isArray(paciente.medicamentos)) {
    return res.status(400).json({ error: 'Ficha o paciente con datos inválidos' })
  }
  // Si la IA no sugería derivar y el profesional igual lo decide, se deriva con la prioridad que traiga la ficha.
  const decidioHumano = !ficha.sugerencia.derivar
  const fichaDerivar: Ficha = decidioHumano ? { ...ficha, sugerencia: { ...ficha.sugerencia, derivar: true } } : ficha

  res.setHeader('Content-Type', 'application/x-ndjson')
  res.setHeader('Cache-Control', 'no-cache')
  const linea = (o: unknown) => res.write(JSON.stringify(o) + '\n')
  try {
    if (decidioHumano) {
      linea({ paso: { id: 'decision', tipo: 'medico', estado: 'ok', titulo: 'Derivación decidida por el profesional', detalle: 'La ficha no sugería derivar; el equipo de salud lo decidió.' } })
    }
    const fin = await ejecutarAgente(fichaDerivar, paciente, (paso) => linea({ paso }))
    linea({ fin })
  } catch (e) {
    linea({ error: (e as Error).message })
  }
  res.end()
}
