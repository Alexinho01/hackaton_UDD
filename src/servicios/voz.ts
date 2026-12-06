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

async function obtenerAudio(texto: string) {
  const guardado = cache.get(texto)
  if (guardado) return guardado
  const r = await fetch('/api/voz', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ texto }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!r.ok) throw new Error(`voz ${r.status}`)
  const blob = await r.blob()
  cache.set(texto, blob)
  return blob
}

// alEmpezar se llama cuando ya suena algo (ElevenLabs o respaldo); hasta entonces la UI muestra "cargando".
export function reproducir(texto: string, alTerminar: () => void, alEmpezar?: () => void): () => void {
  let detenido = false
  let detener = () => {}
  const terminar = () => {
    if (!detenido) alTerminar()
    detenido = true
  }

  obtenerAudio(texto)
    .then(async (blob) => {
      if (detenido) return
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      const liberar = () => URL.revokeObjectURL(url)
      audio.onended = () => {
        liberar()
        terminar()
      }
      // Un mp3 que no decodifica deja la UI en "reproduciendo" para siempre; se cambia a la voz del navegador.
      audio.onerror = () => {
        liberar()
        if (!detenido) detener = hablarConNavegador(texto, terminar)
      }
      detener = () => {
        audio.pause()
        liberar()
      }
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
      alEmpezar?.()
      detener = hablarConNavegador(texto, terminar)
    })

  return () => {
    if (detenido) return
    detenido = true
    detener()
  }
}
