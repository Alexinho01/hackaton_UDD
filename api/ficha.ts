import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Paciente } from '../src/types.ts'
import { generarFichaClaude } from './_lib/ficha-claude.ts'
import { generarFicha } from './_lib/ficha-local.ts'
import { generarFichaSimulada } from './_lib/ficha-simulada.ts'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { paciente, transcripcion } = (req.body ?? {}) as { paciente?: Paciente; transcripcion?: string }
  if (typeof transcripcion !== 'string' || !transcripcion.trim()) return res.status(400).json({ error: 'Falta la transcripción' })
  if (!paciente?.id) return res.status(400).json({ error: 'Falta el paciente' })
  try {
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const ficha = await generarFichaClaude(paciente, transcripcion)
        res.setHeader('x-ficha-modo', 'claude')
        return res.status(200).json(ficha)
      } catch (error) {
        console.error('Claude falló, uso reglas locales:', error)
        res.setHeader('x-ficha-modo', 'local')
        return res.status(200).json(generarFicha(paciente, transcripcion))
      }
    }
    res.setHeader('x-ficha-modo', 'simulado')
    return res.status(200).json(await generarFichaSimulada(paciente, transcripcion))
  } catch (error) {
    console.error('Error al armar la ficha:', error)
    return res.status(502).json({ error: 'No pudimos armar la ficha, reintenta' })
  }
}
