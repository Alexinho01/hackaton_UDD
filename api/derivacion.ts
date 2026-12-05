import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Ficha, Paciente } from '../src/types.ts'
import { ejecutarAgente } from './_lib/agente.ts'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { ficha, paciente } = (req.body ?? {}) as { ficha?: Ficha; paciente?: Paciente }
  if (!ficha?.sugerencia || !paciente?.contactoFamiliar) return res.status(400).json({ error: 'Faltan ficha o paciente' })
  if (!ficha.sugerencia.derivar) return res.status(400).json({ error: 'La ficha no sugiere derivar' })

  res.setHeader('Content-Type', 'application/x-ndjson')
  res.setHeader('Cache-Control', 'no-cache')
  const linea = (o: unknown) => res.write(JSON.stringify(o) + '\n')
  try {
    const fin = await ejecutarAgente(ficha, paciente, (paso) => linea({ paso }))
    linea({ fin })
  } catch (e) {
    linea({ error: (e as Error).message })
  }
  res.end()
}
