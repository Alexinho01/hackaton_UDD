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
const ERROR_GENERICO = 'Falló el dictado. Puedes escribir la atención a mano.'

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
    if (!Constructor || reconocedor.current) return
    const r = new Constructor()
    r.lang = 'es-CL'
    r.continuous = true
    r.interimResults = true
    r.onresult = (evento) => {
      let interino = ''
      for (let i = evento.resultIndex; i < evento.results.length; i++) {
        const resultado = evento.results[i]
        if (resultado.isFinal) callback.current(resultado[0].transcript.trim())
        else interino += resultado[0].transcript
      }
      setParcial(interino)
    }
    r.onerror = (evento) => {
      setError(evento.error === 'not-allowed' || evento.error === 'service-not-allowed' ? ERROR_PERMISO : ERROR_GENERICO)
    }
    r.onend = () => {
      reconocedor.current = null
      setEscuchando(false)
      setParcial('')
    }
    setError(null)
    reconocedor.current = r
    r.start()
    setEscuchando(true)
  }, [Constructor])

  const detener = useCallback(() => {
    reconocedor.current?.stop()
    setParcial('')
  }, [])

  return { soportado, escuchando, parcial, iniciar, detener, error }
}
