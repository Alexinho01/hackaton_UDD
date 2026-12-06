import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Paciente } from '../src/types.js'
import { generarFichaIA } from './_lib/ficha-ia.js'
import { generarFicha } from './_lib/ficha-local.js'
import { generarFichaSimulada } from './_lib/ficha-simulada.js'
import { iaDisponible } from './_lib/ia.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { paciente, transcripcion } = (req.body ?? {}) as { paciente?: Paciente; transcripcion?: string }
  if (typeof transcripcion !== 'string' || !transcripcion.trim()) return res.status(400).json({ error: 'Falta la transcripción' })
  if (transcripcion.length > 20_000) return res.status(400).json({ error: 'La transcripción es demasiado larga' })
  if (!paciente?.id) return res.status(400).json({ error: 'Falta el paciente' })
  try {
    if (iaDisponible()) {
      try {
        const ficha = await generarFichaIA(paciente, transcripcion)
        console.log('[ficha] modo=ia')
        res.setHeader('x-ficha-modo', 'ia')
        return res.status(200).json(ficha)
      } catch (error) {
        console.error('[ficha] modo=respaldo, la IA falló:', error)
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
