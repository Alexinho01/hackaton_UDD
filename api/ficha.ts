import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Paciente } from '../src/types.ts'
import { generarFichaClaude } from './_lib/ficha-claude.ts'
import { generarFichaSimulada } from './_lib/ficha-simulada.ts'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { paciente, transcripcion } = (req.body ?? {}) as { paciente?: Paciente; transcripcion?: string }
  if (typeof transcripcion !== 'string' || !transcripcion.trim()) return res.status(400).json({ error: 'Falta la transcripción' })
  if (!paciente?.id) return res.status(400).json({ error: 'Falta el paciente' })
  const conClaude = !!process.env.ANTHROPIC_API_KEY
  try {
    const ficha = await (conClaude ? generarFichaClaude : generarFichaSimulada)(paciente, transcripcion)
    res.setHeader('x-ficha-modo', conClaude ? 'claude' : 'simulado')
    return res.status(200).json(ficha)
  } catch (error) {
    console.error('Error al armar la ficha:', error)
    return res.status(502).json({ error: 'No pudimos armar la ficha, reintenta' })
  }
}
