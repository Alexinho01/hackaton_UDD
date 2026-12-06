import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCheck, MessageCircleOff, Square, Stethoscope, Volume2 } from 'lucide-react'
import { theme } from '../theme'
import type { Paciente as PacienteT } from '../types'
import pacientes from '../../data/pacientes.json'
import redSalud from '../../data/red-salud.json'
import { useEstado } from '../estado/contexto'

// Respaldo para mostrar la pantalla sola, sin pasar por la derivación.
const MENSAJE_EJEMPLO: Record<string, string> = {
  'luis-carrasco': [
    'Hola Luis. Por lo que nos contó hoy (mareo desde ayer con presión alta), es importante que lo vea un médico hoy mismo. No es un diagnóstico: lo va a evaluar el equipo del hospital.',
    'Lo esperan en el Hospital Clínico San José del Valle, Av. Independencia 1027, Santiago, hoy a las 16:30.',
    'Va a llegar en ambulancia municipal, que sale de la posta a las 15:15. Avisamos a Marcela Carrasco (hija).',
    'Siga tomando sus medicamentos de siempre (Enalapril 10 mg cada 12 h, Metformina 850 mg cada 12 h, Aspirina 100 mg al día), salvo que el médico le diga otra cosa. Lleve esos remedios y su carnet.',
    `Cualquier duda, llame a la posta: ${redSalud.posta.telefono}.`,
  ].join('\n\n'),
}

const leerEjemplo = (id: string) => MENSAJE_EJEMPLO[id] ?? null

const sintesis = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

// Chrome carga las voces en diferido y avisa con voiceschanged.
const suscribirVoces = (avisar: () => void) => {
  sintesis?.addEventListener('voiceschanged', avisar)
  return () => sintesis?.removeEventListener('voiceschanged', avisar)
}
const vozEspanol = () => {
  const voces = sintesis?.getVoices().filter((v) => v.lang.toLowerCase().startsWith('es')) ?? []
  const preferida = ['es-cl', 'es-us', 'es-419', 'es-mx', 'es-es']
    .map((lang) => voces.find((v) => v.lang.toLowerCase() === lang))
    .find(Boolean)
  return (preferida ?? voces[0])?.voiceURI ?? null
}

const horaActual = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' })

const boton: CSSProperties = {
  minHeight: theme.touchMin,
  padding: `0 ${theme.space.md}`,
  borderRadius: theme.radius.md,
  border: `1px solid ${theme.colors.primario}`,
  background: theme.colors.superficie,
  color: theme.colors.primario,
  fontFamily: 'inherit',
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.bold,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.space.sm,
}
const botonPrimario: CSSProperties = { ...boton, background: theme.colors.primario, color: theme.colors.primarioTexto }

export default function Paciente() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const paciente = (pacientes as PacienteT[]).find((p) => p.id === id)
  // El mensaje aprobado en Derivación manda; el ejemplo es solo para ver la pantalla suelta.
  const { obtenerDerivacion, obtenerFicha, cargando } = useEstado()
  const aprobado = obtenerDerivacion(id)?.mensajePaciente
  // Sin derivación llegan las indicaciones que el profesional aprobó al cerrar la atención.
  // Vacías significa que todavía no las aprueba, así que no hay nada que mostrar.
  const indicaciones = obtenerFicha(id)?.indicacionesPaciente.trim() || null
  // Durante la carga no se cae al ejemplo: le mostraría al paciente una hora distinta de la agendada.
  const ejemplo = cargando || !paciente ? null : leerEjemplo(paciente.id)
  const mensaje = aprobado?.aprobado ? aprobado.texto : (indicaciones ?? ejemplo)
  const voz = useSyncExternalStore(suscribirVoces, vozEspanol, () => null)
  const [hablando, setHablando] = useState(false)

  useEffect(() => () => sintesis?.cancel(), [])

  const escuchar = () => {
    if (!sintesis || !mensaje) return
    if (hablando) {
      sintesis.cancel()
      setHablando(false)
      return
    }
    const frase = new SpeechSynthesisUtterance(mensaje)
    const elegida = sintesis.getVoices().find((v) => v.voiceURI === voz)
    if (elegida) frase.voice = elegida
    frase.lang = elegida?.lang ?? 'es-CL'
    frase.rate = 0.9
    frase.onend = () => setHablando(false)
    frase.onerror = () => setHablando(false)
    sintesis.cancel()
    sintesis.speak(frase)
    setHablando(true)
  }

  if (!paciente) {
    return (
      <main style={{ maxWidth: '480px', margin: '0 auto' }}>
        <div role="alert" style={{ background: theme.colors.alertaRojaFondo, border: `1px solid ${theme.colors.alertaRoja}`, borderRadius: theme.radius.md, padding: theme.space.md }}>
          <p style={{ margin: `0 0 ${theme.space.md}`, color: theme.colors.alertaRoja, fontWeight: theme.font.weight.bold }}>
            No encontramos a este paciente
          </p>
          <button type="button" style={botonPrimario} onClick={() => navigate('/')}>
            Volver a la lista
          </button>
        </div>
      </main>
    )
  }

  const nombre = paciente.nombre.split(' ')[0]

  return (
    <main style={{ maxWidth: '480px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: theme.space.sm }}>
        <button type="button" style={{ ...boton, padding: 0, width: theme.touchMin }} onClick={() => navigate('/')} aria-label="Volver a la lista de pacientes">
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <p style={{ margin: 0, color: theme.colors.textoSuave }}>
          Así le llega el mensaje a {nombre} en su celular ({paciente.telefono})
        </p>
      </div>

      <section
        aria-label={`Chat de ${redSalud.posta.nombre} con ${nombre}`}
        style={{
          border: `10px solid ${theme.colors.marcoCelular}`,
          borderRadius: theme.radius.lg,
          overflow: 'hidden',
          background: theme.colors.whatsappFondo,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '640px',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: theme.space.sm,
            padding: `${theme.space.sm} ${theme.space.md}`,
            background: theme.colors.whatsappEncabezado,
            color: theme.colors.whatsappEncabezadoTexto,
          }}
        >
          <span
            style={{
              width: theme.touchMin,
              height: theme.touchMin,
              borderRadius: theme.radius.pill,
              background: theme.colors.primarioSuave,
              color: theme.colors.primario,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Stethoscope size={24} aria-hidden="true" />
          </span>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: theme.font.size.md }}>{redSalud.posta.nombre}</h1>
            <p style={{ margin: 0, fontSize: theme.font.size.xs }}>{redSalud.posta.telefono}</p>
          </div>
        </header>

        {mensaje ? (
          <>
            <ol style={{ listStyle: 'none', margin: 0, padding: theme.space.md, display: 'flex', flexDirection: 'column', gap: theme.space.sm, flex: 1 }}>
              {mensaje.split(/\n\s*\n/).map((parrafo, i) => (
                <li
                  key={i}
                  style={{
                    alignSelf: 'flex-start',
                    maxWidth: '88%',
                    background: theme.colors.superficie,
                    borderRadius: theme.radius.md,
                    borderTopLeftRadius: i === 0 ? theme.radius.sm : theme.radius.md,
                    boxShadow: theme.shadow.card,
                    padding: `${theme.space.sm} ${theme.space.md}`,
                    lineHeight: theme.font.lineHeight,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {parrafo.trim()}
                  <span
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'center',
                      gap: theme.space.xs,
                      marginTop: theme.space.xs,
                      color: theme.colors.textoSuave,
                      fontSize: theme.font.size.xs,
                    }}
                  >
                    {horaActual}
                    <CheckCheck size={16} aria-label="Leído" />
                  </span>
                </li>
              ))}
            </ol>
            {voz && (
              <div style={{ padding: theme.space.md, background: theme.colors.superficieSuave }}>
                <button
                  type="button"
                  onClick={escuchar}
                  aria-pressed={hablando}
                  style={{ ...botonPrimario, width: '100%', minHeight: '64px', fontSize: theme.font.size.lg }}
                >
                  {hablando ? <Square size={24} aria-hidden="true" /> : <Volume2 size={28} aria-hidden="true" />}
                  {hablando ? 'Detener' : 'Escuchar'}
                </button>
              </div>
            )}
          </>
        ) : (
          <div
            role="status"
            style={{ flex: 1, display: 'grid', placeItems: 'center', alignContent: 'center', gap: theme.space.sm, padding: theme.space.lg, textAlign: 'center' }}
          >
            {!cargando && <MessageCircleOff size={40} aria-hidden="true" color={theme.colors.textoSuave} />}
            <p style={{ margin: 0, fontWeight: theme.font.weight.bold }}>
              {cargando ? `Cargando el mensaje de ${nombre}…` : `Todavía no hay mensaje para ${nombre}`}
            </p>
            {!cargando && (
              <p style={{ margin: 0, color: theme.colors.textoSuave }}>Aparece acá cuando el TENS apruebe la derivación.</p>
            )}
          </div>
        )}
      </section>
    </main>
  )
}
