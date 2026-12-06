import type { VercelRequest, VercelResponse } from '@vercel/node'
import { reiniciar } from './_lib/db.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  if (req.headers['x-confirmar'] !== 'reiniciar') return res.status(400).json({ error: 'Falta confirmar el reinicio' })
  try {
    await reiniciar()
    return res.status(200).json({ ok: true })
  } catch (e) {
    console.error(e)
    return res.status(502).json({ error: 'No pudimos acceder a la base de datos. Inténtalo de nuevo.' })
  }
}
