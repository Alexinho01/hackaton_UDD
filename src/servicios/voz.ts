const cache = new Map<string, Blob>()

const sintesis = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

function vozEspanol() {
  const voces = sintesis?.getVoices().filter((v) => v.lang.toLowerCase().startsWith('es')) ?? []
  return voces.find((v) => v.lang.toLowerCase() === 'es-cl') ?? voces[0]
}

function hablarConNavegador(texto: string, alTerminar: () => void) {
  if (!sintesis) {
    alTerminar()
    return () => {}
  }
  const frase = new SpeechSynthesisUtterance(texto)
  const voz = vozEspanol()
  if (voz) frase.voice = voz
  frase.lang = voz?.lang ?? 'es-CL'
  frase.rate = 0.9
  frase.onend = alTerminar
  frase.onerror = alTerminar
  sintesis.cancel()
  sintesis.speak(frase)
  return () => sintesis.cancel()
}

async function obtenerAudio(texto: string, signal: AbortSignal = AbortSignal.timeout(15_000)) {
  const guardado = cache.get(texto)
  if (guardado) return guardado
  const r = await fetch('/api/voz', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ texto }),
    signal,
  })
  if (!r.ok) throw new Error(`voz ${r.status}`)
  const blob = await r.blob()
  cache.set(texto, blob)
  return blob
}

// Descarga el audio en segundo plano y lo deja en el caché; reproducir() lo usa si ya llegó.
// Devuelve la función que aborta la descarga.
export function precargar(texto: string): () => void {
  if (cache.has(texto)) return () => {}
  const ctl = new AbortController()
  const limite = setTimeout(() => ctl.abort(), 15_000)
  obtenerAudio(texto, ctl.signal).catch(() => {}).finally(() => clearTimeout(limite))
  return () => ctl.abort()
}

// WAV vacío: sirve para que Safari marque el elemento como "iniciado por el usuario".
const SILENCIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='

// Debe llamarse dentro del handler del toque, antes de cualquier await: iOS solo deja reproducir
// después de un fetch con el elemento Audio y la síntesis que ya se activaron en ese gesto.
// alEmpezar se llama cuando ya suena algo (ElevenLabs o respaldo); hasta entonces la UI muestra "cargando".
export function reproducir(texto: string, alTerminar: () => void, alEmpezar?: () => void): () => void {
  let detenido = false
  const audio = new Audio(SILENCIO)
  audio.play().catch(() => {})
  sintesis?.speak(new SpeechSynthesisUtterance(''))
  let url: string | null = null
  const liberar = () => {
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  let detener = () => {
    audio.pause()
    liberar()
  }
  const terminar = () => {
    if (!detenido) alTerminar()
    detenido = true
  }

  obtenerAudio(texto)
    .then(async (blob) => {
      if (detenido) return
      url = URL.createObjectURL(blob)
      audio.onended = () => {
        liberar()
        terminar()
      }
      // Un mp3 que no decodifica deja la UI en "reproduciendo" para siempre; se cambia a la voz del navegador.
      audio.onerror = () => {
        liberar()
        if (!detenido) detener = hablarConNavegador(texto, terminar)
      }
      audio.src = url
      try {
        await audio.play()
        alEmpezar?.()
      } catch (e) {
        liberar()
        throw e
      }
    })
    .catch(() => {
      if (detenido) return
      audio.pause()
      alEmpezar?.()
      detener = hablarConNavegador(texto, terminar)
    })

  return () => {
    if (detenido) return
    detenido = true
    detener()
  }
}
