import { useCallback, useEffect, useRef, useState } from 'react'

interface Reconocedor {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((evento: SpeechRecognitionEvent) => void) | null
  onerror: ((evento: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type ConstructorReconocedor = new () => Reconocedor

// TypeScript no trae los tipos de SpeechRecognition; Chrome lo expone con prefijo webkit.
function obtenerConstructor(): ConstructorReconocedor | undefined {
  const w = window as unknown as { SpeechRecognition?: ConstructorReconocedor; webkitSpeechRecognition?: ConstructorReconocedor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

const ERROR_PERMISO = 'No pudimos usar el micrófono. Revisa el permiso del navegador.'

function mensajeDeError(codigo: string): string | null {
  if (codigo === 'aborted') return null
  if (codigo === 'not-allowed' || codigo === 'service-not-allowed') return ERROR_PERMISO
  if (codigo === 'no-speech') return 'No escuchamos nada. Toca Dictar y habla cerca del celular.'
  if (codigo === 'audio-capture') return 'Otra app está usando el micrófono. Ciérrala y vuelve a tocar Dictar.'
  if (codigo === 'network') return 'El dictado necesita internet. Revisa la conexión o escribe la atención a mano.'
  return `Falló el dictado (${codigo}). Puedes escribir la atención a mano.`
}

export function useDictado(alTextoFinal: (texto: string) => void) {
  const Constructor = obtenerConstructor()
  const soportado = Constructor !== undefined
  const [escuchando, setEscuchando] = useState(false)
  const [parcial, setParcial] = useState('')
  const [error, setError] = useState<string | null>(null)
  const reconocedor = useRef<Reconocedor | null>(null)
  const callback = useRef(alTextoFinal)

  useEffect(() => {
    callback.current = alTextoFinal
  })

  useEffect(() => () => reconocedor.current?.abort(), [])

  const iniciar = useCallback(() => {
    if (!Constructor) return
    // En Chrome de Android a veces llega el error sin un onend después; sin esto el botón quedaba muerto.
    reconocedor.current?.abort()
    const r = new Constructor()
    r.lang = 'es-CL'
    r.continuous = true
    r.interimResults = true
    // Un reconocedor reemplazado sigue disparando eventos (p. ej. onerror "aborted"); no deben pisar al nuevo.
    r.onresult = (evento) => {
      if (reconocedor.current !== r) return
      let interino = ''
      for (let i = evento.resultIndex; i < evento.results.length; i++) {
        const resultado = evento.results[i]
        if (resultado.isFinal) callback.current(resultado[0].transcript.trim())
        else interino += resultado[0].transcript
      }
      setParcial(interino)
    }
    r.onerror = (evento) => {
      if (reconocedor.current !== r) return
      const mensaje = mensajeDeError(evento.error)
      if (mensaje) setError(mensaje)
      reconocedor.current = null
      setEscuchando(false)
      setParcial('')
    }
    r.onend = () => {
      if (reconocedor.current !== r) return
      reconocedor.current = null
      setEscuchando(false)
      setParcial('')
    }
    setError(null)
    reconocedor.current = r
    try {
      r.start()
      setEscuchando(true)
    } catch {
      reconocedor.current = null
      setError(mensajeDeError('start'))
    }
  }, [Constructor])

  const detener = useCallback(() => {
    reconocedor.current?.stop()
    setParcial('')
  }, [])

  return { soportado, escuchando, parcial, iniciar, detener, error }
}
