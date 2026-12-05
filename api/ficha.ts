import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Paciente } from '../src/types.ts'
import { generarFicha } from './_lib/ficha-local.ts'

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { paciente, transcripcion } = (req.body ?? {}) as { paciente?: Paciente; transcripcion?: string }
  if (typeof transcripcion !== 'string' || !transcripcion.trim()) return res.status(400).json({ error: 'Falta la transcripción' })
  if (!paciente?.id) return res.status(400).json({ error: 'Falta el paciente' })
  res.status(200).json(generarFicha(paciente, transcripcion))
}
