import type { VercelRequest, VercelResponse } from '@vercel/node'
import { iaDisponible } from './_lib/ia.js'
import { inscripcionIA, inscripcionLocal } from './_lib/registro.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { texto } = (req.body ?? {}) as { texto?: string }
  if (typeof texto !== 'string' || !texto.trim()) return res.status(400).json({ error: 'Falta lo dictado' })
  if (texto.length > 5_000) return res.status(400).json({ error: 'El dictado es demasiado largo' })
  if (iaDisponible()) {
    try {
      const datos = await inscripcionIA(texto)
      res.setHeader('x-inscripcion-modo', 'ia')
      return res.status(200).json(datos)
    } catch (error) {
      console.error('[inscripcion] modo=respaldo, la IA falló:', error)
    }
  }
  res.setHeader('x-inscripcion-modo', 'local')
  return res.status(200).json(inscripcionLocal(texto))
}
