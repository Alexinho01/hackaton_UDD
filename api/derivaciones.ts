import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Derivacion } from '../src/types.js'
import { crearDerivacion, listarDerivaciones } from './_lib/db.js'

const FALLO_BASE = 'No pudimos acceder a la base de datos. Inténtalo de nuevo.'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    try {
      return res.status(200).json(await listarDerivaciones())
    } catch (e) {
      console.error(e)
      return res.status(502).json({ error: FALLO_BASE })
    }
  }
  if (req.method === 'POST') {
    const { atencionId, derivacion } = (req.body ?? {}) as { atencionId?: string; derivacion?: Derivacion }
    if (!atencionId || typeof atencionId !== 'string') return res.status(400).json({ error: 'Falta el id de la atención' })
    if (typeof derivacion?.id !== 'string' || !derivacion.id || typeof derivacion.ficha?.pacienteId !== 'string' || !derivacion.ficha.sugerencia) {
      return res.status(400).json({ error: 'Falta la derivación' })
    }
    try {
      await crearDerivacion(atencionId, derivacion)
      return res.status(200).json({ ok: true })
    } catch (e) {
      console.error(e)
      return res.status(502).json({ error: FALLO_BASE })
    }
  }
  return res.status(405).json({ error: 'Usa GET o POST' })
}
