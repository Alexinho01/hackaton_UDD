import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Ficha } from '../src/types.js'
import { crearAtencion, listarAtenciones } from './_lib/db.js'

const FALLO_BASE = 'No pudimos acceder a la base de datos. Inténtalo de nuevo.'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const { pacienteId } = req.query
    if (pacienteId !== undefined && typeof pacienteId !== 'string') return res.status(400).json({ error: 'pacienteId inválido' })
    try {
      return res.status(200).json(await listarAtenciones(pacienteId || undefined))
    } catch (e) {
      console.error(e)
      return res.status(502).json({ error: FALLO_BASE })
    }
  }
  if (req.method === 'POST') {
    const { ficha } = (req.body ?? {}) as { ficha?: Ficha }
    if (typeof ficha?.pacienteId !== 'string' || !ficha.pacienteId || !ficha.sugerencia) return res.status(400).json({ error: 'Falta la ficha de la atención' })
    try {
      return res.status(200).json(await crearAtencion(ficha))
    } catch (e) {
      console.error(e)
      return res.status(502).json({ error: FALLO_BASE })
    }
  }
  return res.status(405).json({ error: 'Usa GET o POST' })
}
