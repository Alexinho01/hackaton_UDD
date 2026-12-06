import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useVolver } from '../estado/useVolver'
import { CheckCheck, MessageCircleOff, Square, Stethoscope, Volume2 } from 'lucide-react'
import { theme } from '../theme'
import Aviso from '../componentes/Aviso'
import Boton from '../componentes/Boton'
import { Tarjeta } from '../componentes/Grupo'
import Pantalla from '../componentes/Pantalla'
import PasosFlujo from '../componentes/PasosFlujo'
import redSalud from '../../data/red-salud.json'
import { useEstado } from '../estado/contexto'
import { precargar, reproducir } from '../servicios/voz'

// Respaldo para mostrar la pantalla sola, sin pasar por la derivación.
const MENSAJE_EJEMPLO: Record<string, string> = {
  'luis-carrasco': [
    'Hola Luis. Por lo que nos contó hoy (mareo desde ayer con presión alta), es importante que lo vea un médico hoy mismo. No es un diagnóstico: lo va a evaluar el equipo del hospital.',
    'Lo esperan en el Hospital Provincial Santa Teresa, Av. Bernardo O’Higgins 2150, Santa Teresa, hoy a las 16:30.',
    `Va a llegar en ambulancia municipal, que sale de ${redSalud.posta.nombre} a las 15:15. Avisamos a Marcela Carrasco (hija).`,
    'Siga tomando sus medicamentos de siempre (Enalapril 10 mg cada 12 h, Metformina 850 mg cada 12 h, Aspirina 100 mg al día), salvo que el médico le diga otra cosa. Lleve esos remedios y su carnet.',
    `Cualquier duda, llame a ${redSalud.posta.nombre} al ${redSalud.posta.telefono}.`,
  ].join('\n\n'),
}

const leerEjemplo = (id: string) => MENSAJE_EJEMPLO[id] ?? null

export default function Paciente() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const volver = useVolver('/pacientes')
  const desdeListo = (useLocation().state as { desdeListo?: boolean } | null)?.desdeListo === true
  const { obtenerPaciente, obtenerDerivacion, obtenerFicha, cargando } = useEstado()
  const paciente = obtenerPaciente(id)
  const derivacion = obtenerDerivacion(id)
  // El ejemplo trae una hora fija: mostrarlo mientras carga pisa la hora que acaba de agendar.
  const ejemplo = cargando || !paciente ? null : leerEjemplo(paciente.id)
  // Con derivación manda su mensaje. Sin ella, las indicaciones con las que el profesional cerró.
  const mensaje = derivacion
    ? (derivacion.mensajePaciente?.aprobado ? derivacion.mensajePaciente.texto : null)
    : (obtenerFicha(id)?.indicacionesPaciente?.trim() || ejemplo)
  const [hablando, setHablando] = useState(false)
  const [cargandoVoz, setCargandoVoz] = useState(false)
  const detener = useRef<(() => void) | null>(null)

  useEffect(() => () => detener.current?.(), [])
  useEffect(() => (mensaje ? precargar(mensaje) : undefined), [mensaje])

  const escuchar = () => {
    if (!mensaje) return
    if (hablando) {
      detener.current?.()
      setHablando(false)
      setCargandoVoz(false)
      return
    }
    setHablando(true)
    setCargandoVoz(true)
    detener.current = reproducir(
      mensaje,
      () => setHablando(false),
      () => setCargandoVoz(false),
    )
  }

  if (!paciente) {
    return (
      <Pantalla pie={<Boton variante="primario" ancho="completo" onClick={() => navigate('/pacientes', { replace: true })}>Volver a la lista</Boton>}>
        <Aviso tono="rojo" role="alert" style={{ fontWeight: theme.font.weight.semibold }}>No encontramos a este paciente</Aviso>
      </Pantalla>
    )
  }

  const nombre = paciente.nombre.split(' ')[0]
  const horaActual = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' })

  return (
    <Pantalla
      rol="Vista del paciente"
      atras={desdeListo ? { onClick: volver, texto: 'Volver al resumen' } : { onClick: volver, etiqueta: 'Volver' }}
      pie={
        mensaje && (
          <button
            type="button"
            className="pulsable"
            onClick={escuchar}
            aria-pressed={hablando}
            style={{
              width: '100%',
              minHeight: theme.touchGrande,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space.sm,
              padding: `${theme.space.sm} ${theme.space.md}`,
              border: 0,
              borderRadius: theme.radius.boton,
              background: theme.colors.primario,
              color: theme.colors.primarioTexto,
              fontFamily: 'inherit',
              fontSize: theme.font.size.title3,
              fontWeight: theme.font.weight.semibold,
              cursor: 'pointer',
            }}
          >
            {hablando ? <Square size={theme.icono.lg} aria-hidden="true" /> : <Volume2 size={theme.icono.xl} aria-hidden="true" />}
            <span aria-live="polite">{cargandoVoz ? 'Cargando voz…' : hablando ? 'Detener' : 'Escuchar'}</span>
          </button>
        )
      }
    >
      {mensaje && <PasosFlujo paso={derivacion ? 4 : 3} conDerivacion={!!derivacion} />}
      <p style={{ margin: `0 0 ${theme.space.md}`, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>
        {paciente.edad < 15
          ? `Así le llega el mensaje a ${paciente.contactoFamiliar.nombre.split(' ')[0]}, ${paciente.contactoFamiliar.relacion.toLowerCase()} de ${nombre}, en su celular (${paciente.contactoFamiliar.telefono})`
          : `Así le llega el mensaje a ${nombre} en su celular (${paciente.telefono})`}
      </p>

      <section aria-label={`Chat de ${redSalud.posta.nombre} con ${nombre}`}>
        <Tarjeta>
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: theme.space.fila,
              padding: theme.space.md,
              borderBottom: `${theme.hairline} solid ${theme.colors.separador}`,
            }}
          >
            <span
              style={{
                width: theme.touchMin,
                height: theme.touchMin,
                borderRadius: theme.radius.pill,
                border: `${theme.hairline} solid ${theme.colors.primario}`,
                color: theme.colors.primario,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Stethoscope size={theme.icono.lg} aria-hidden="true" />
            </span>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold, lineHeight: theme.font.lineHeightTitulo }}>
                {redSalud.posta.nombre}
              </h1>
              <p style={{ margin: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>{redSalud.posta.telefono}</p>
            </div>
          </header>

          {mensaje ? (
            <ol style={{ listStyle: 'none', margin: 0, padding: theme.space.md, display: 'flex', flexDirection: 'column', gap: theme.space.sm }}>
              {mensaje.split(/\n\s*\n/).map((parrafo, i) => (
                <li
                  key={i}
                  style={{
                    alignSelf: 'flex-start',
                    maxWidth: theme.anchoBurbuja,
                    background: theme.colors.superficie,
                    border: `${theme.hairline} solid ${theme.colors.separador}`,
                    borderRadius: theme.radius.boton,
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
                      color: theme.tonos.gris.texto,
                      fontSize: theme.font.size.caption,
                    }}
                  >
                    {horaActual}
                    <CheckCheck size={theme.icono.sm} role="img" aria-label="Leído" />
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <div
              role="status"
              aria-busy={cargando}
              style={{ display: 'grid', placeItems: 'center', gap: theme.space.sm, padding: theme.space.lg, textAlign: 'center' }}
            >
              {!cargando && <MessageCircleOff size={theme.icono.xl} aria-hidden="true" color={theme.colors.textoSuave} />}
              <p style={{ margin: 0, fontWeight: theme.font.weight.semibold }}>
                {cargando ? `Cargando el mensaje de ${nombre}…` : `Todavía no hay mensaje para ${nombre}`}
              </p>
              {!cargando && (
                <p style={{ margin: 0, color: theme.colors.textoSuave, fontSize: theme.font.size.subhead }}>Aparece acá cuando el profesional envíe las indicaciones o apruebe la derivación.</p>
              )}
            </div>
          )}
        </Tarjeta>
      </section>
    </Pantalla>
  )
}
