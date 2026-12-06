import type { VercelRequest, VercelResponse } from '@vercel/node'

const MAX_CARACTERES = 1500

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' })
  const { texto } = (req.body ?? {}) as { texto?: unknown }
  if (typeof texto !== 'string' || !texto.trim() || texto.length > MAX_CARACTERES) {
    return res.status(400).json({ error: `Falta el texto o supera los ${MAX_CARACTERES} caracteres` })
  }
  const clave = process.env.ELEVENLABS_API_KEY
  if (!clave) return res.status(503).json({ error: 'voz no configurada' })

  const voz = process.env.ELEVENLABS_VOICE_ID ?? 'JBFqnCBsd6RMkjVDRZzb'
  const pedir = (conIdioma: boolean) =>
    fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': clave, 'content-type': 'application/json', accept: 'audio/mpeg' },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({ text: texto, model_id: 'eleven_multilingual_v2', ...(conIdioma && { language_code: 'es' }) }),
    })
  try {
    let r = await pedir(true)
    // Algunos modelos rechazan language_code con 400/422; con otros errores (clave, cuota) reintentar solo gasta tiempo.
    if (r.status === 400 || r.status === 422) r = await pedir(false)
    if (!r.ok) {
      console.error('ElevenLabs respondió', r.status)
      return res.status(502).json({ error: 'No pudimos generar la voz' })
    }
    const audio = Buffer.from(await r.arrayBuffer())
    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('Cache-Control', 'public, max-age=86400')
    return res.status(200).send(audio)
  } catch (e) {
    console.error(e)
    return res.status(502).json({ error: 'No pudimos generar la voz' })
  }
}
