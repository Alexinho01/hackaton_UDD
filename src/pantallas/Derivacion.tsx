import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Ambulance, Building2, CalendarClock, MessageSquareText, Stethoscope, Users, type LucideIcon } from 'lucide-react'
import { theme } from '../theme'
import type { Derivacion as DerivacionT, PasoDerivacion, Prioridad } from '../types'
import { useEstado } from '../estado/contexto'
import Boton from '../componentes/Boton'

const ICONOS: Record<PasoDerivacion['tipo'], LucideIcon> = {
  hospital: Building2,
  hora: CalendarClock,
  traslado: Ambulance,
  familia: Users,
  medico: Stethoscope,
  mensaje: MessageSquareText,
}
const ESTADOS: Record<PasoDerivacion['estado'], { etiqueta: string; color: string; fondo: string }> = {
  en_curso: { etiqueta: 'En curso', color: theme.colors.primario, fondo: theme.colors.primarioSuave },
  ok: { etiqueta: 'Listo', color: theme.colors.ok, fondo: theme.colors.okFondo },
  reintento: { etiqueta: 'Reintento', color: theme.colors.alertaAmarilla, fondo: theme.colors.alertaAmarillaFondo },
  error: { etiqueta: 'Error', color: theme.colors.alertaRoja, fondo: theme.colors.alertaRojaFondo },
}
const PRIORIDAD: Record<Prioridad, { color: string; fondo: string }> = {
  alta: { color: theme.colors.alertaRoja, fondo: theme.colors.alertaRojaFondo },
  media: { color: theme.colors.alertaAmarilla, fondo: theme.colors.alertaAmarillaFondo },
  baja: { color: theme.colors.ok, fondo: theme.colors.okFondo },
}

const tarjeta: CSSProperties = {
  background: theme.colors.superficie,
  border: `1px solid ${theme.colors.borde}`,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadow.card,
  padding: theme.space.md,
}
const boton: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: '100%',
  minHeight: theme.touchMin,
  minWidth: theme.touchMin,
  padding: `${theme.space.sm} ${theme.space.md}`,
  borderRadius: theme.radius.md,
  border: `1px solid ${theme.colors.primario}`,
  background: theme.colors.superficie,
  color: theme.colors.primario,
  fontFamily: 'inherit',
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.bold,
  lineHeight: theme.font.lineHeight,
  textAlign: 'center',
  whiteSpace: 'normal',
  cursor: 'pointer',
}

const panel: CSSProperties = {
  margin: 0,
  padding: theme.space.lg,
  textAlign: 'center',
  background: theme.colors.superficie,
  color: theme.colors.texto,
  border: `1px solid ${theme.colors.borde}`,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadow.card,
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.medium,
}

const avisoRojo: CSSProperties = {
  margin: 0,
  padding: theme.space.md,
  borderRadius: theme.radius.md,
  background: theme.colors.alertaRojaFondo,
  color: theme.colors.alertaRoja,
  border: `1px solid ${theme.colors.alertaRoja}`,
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.bold,
}
const botonPrimario: CSSProperties = { ...boton, background: theme.colors.primario, color: theme.colors.primarioTexto }

const hora = (iso: string) =>
  new Date(iso).toLocaleString('es-CL', { weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' })
const horaCorta = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' })

export default function Derivacion() {
  const navigate = useNavigate()
  // La ruta trae el pacienteId: Atención guarda la ficha en el estado y acá se lee de ahí.
  const { id = '' } = useParams()
  const { obtenerPaciente, obtenerFicha, guardarDerivacion, cargando: cargandoEstado } = useEstado()
  const paciente = obtenerPaciente(id)
  const ficha = obtenerFicha(id)
  const [pasos, setPasos] = useState<PasoDerivacion[]>([])
  const [fin, setFin] = useState<DerivacionT | null>(null)
  const [error, setError] = useState<{ texto: string; reintentable: boolean } | null>(null)
  const [intento, setIntento] = useState(0)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')

  useEffect(() => {
    // El abort evita que StrictMode deje dos lecturas del stream escribiendo el mismo estado.
    if (!paciente || !ficha) return
    const ctl = new AbortController()
    ;(async () => {
      try {
        const resp = await fetch('/api/derivacion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ficha: ficha, paciente: paciente }),
          signal: ctl.signal,
        })
        if (!resp.ok || !resp.body) {
          const cuerpo = (await resp.json().catch(() => null)) as { error?: string } | null
          setError({ texto: cuerpo?.error ?? 'El servidor no respondió', reintentable: resp.status >= 500 })
          return
        }
        const lector = resp.body.pipeThrough(new TextDecoderStream()).getReader()
        let resto = ''
        for (;;) {
          const { done, value } = await lector.read()
          if (done) break
          const lineas = (resto + value).split('\n')
          resto = lineas.pop() ?? ''
          for (const l of lineas.filter(Boolean)) {
            const ev = JSON.parse(l) as { paso?: PasoDerivacion; fin?: DerivacionT; error?: string }
            if (ev.paso) {
              const p = ev.paso
              setPasos((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p]))
            }
            if (ev.fin) {
              setFin(ev.fin)
              setTexto(ev.fin.mensajePaciente.texto)
            }
            if (ev.error) setError({ texto: ev.error, reintentable: true })
          }
        }
      } catch (e) {
        if (!ctl.signal.aborted) setError({ texto: (e as Error).message, reintentable: true })
      }
    })()
    return () => ctl.abort()
  }, [intento, paciente, ficha])

  const reintentar = () => {
    setPasos([])
    setFin(null)
    setError(null)
    setIntento((n) => n + 1)
  }
  const aprobar = () => {
    if (!fin || !paciente) return
    guardarDerivacion(paciente.id, { ...fin, mensajePaciente: { texto, aprobado: true } })
    navigate(`/paciente/${paciente.id}`)
  }

  if (!paciente) {
    return (
      <main style={{ maxWidth: theme.anchoMax, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        <p role="alert" style={avisoRojo}>No encontramos a este paciente</p>
        <Boton variante="primario" ancho="completo" onClick={() => navigate('/')}>Volver al inicio</Boton>
      </main>
    )
  }
  // Mientras llega el estado todavía no se sabe si hay ficha; decir que no hay manda a redictar
  // una atención que ya existe.
  if (cargandoEstado) {
    return (
      <main style={{ maxWidth: theme.anchoMax, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        <Boton variante="secundario" ancho="completo" onClick={() => navigate('/')}>Volver al inicio</Boton>
        <p role="status" aria-busy="true" style={panel}>Cargando la ficha…</p>
      </main>
    )
  }
  if (!ficha) {
    return (
      <main style={{ maxWidth: theme.anchoMax, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        <h1 style={{ margin: 0, fontSize: theme.font.size.lg }}>{paciente.nombre}</h1>
        <p style={panel}>
          Todavía no hay una ficha para derivar. Atiende al paciente y vuelve desde ahí.
        </p>
        <Boton variante="primario" ancho="completo" onClick={() => navigate(`/atencion/${paciente.id}`)}>
          Ir a la atención
        </Boton>
      </main>
    )
  }

  const prioridad = ficha.sugerencia.prioridad
  const cargando = pasos.length === 0 && !error && !fin

  return (
    <main style={{ maxWidth: '480px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
      <Boton variante="secundario" ancho="completo" onClick={() => navigate('/')}>Volver al inicio</Boton>
      <header style={tarjeta}>
        <h1 style={{ margin: 0, fontSize: theme.font.size.lg }}>{paciente.nombre}</h1>
        <p style={{ margin: `${theme.space.xs} 0 ${theme.space.sm}`, color: theme.colors.textoSuave }}>
          {paciente.edad} años · {ficha.motivoConsulta}
        </p>
        <span
          style={{
            display: 'inline-block',
            padding: `${theme.space.xs} ${theme.space.sm}`,
            borderRadius: theme.radius.pill,
            background: PRIORIDAD[prioridad].fondo,
            color: PRIORIDAD[prioridad].color,
            fontWeight: theme.font.weight.bold,
            fontSize: theme.font.size.sm,
          }}
        >
          Prioridad {prioridad}
        </span>
      </header>

      <section aria-labelledby="titulo-pasos">
        <h2 id="titulo-pasos" style={{ fontSize: theme.font.size.md, margin: `0 0 ${theme.space.sm}` }}>
          Coordinando la derivación
        </h2>
        {cargando && (
          <p role="status" aria-busy="true" style={{ ...panel, margin: 0 }}>
            Preparando la derivación…
          </p>
        )}
        <ol aria-live="polite" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {pasos.map((p, i) => {
            const e = ESTADOS[p.estado]
            const Icono = ICONOS[p.tipo]
            return (
              <li key={p.id} style={{ display: 'flex', gap: theme.space.md }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span
                    style={{
                      width: theme.touchMin,
                      height: theme.touchMin,
                      borderRadius: theme.radius.pill,
                      background: e.fondo,
                      color: e.color,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icono size={22} aria-hidden="true" />
                  </span>
                  {i < pasos.length - 1 && <span style={{ flex: 1, width: '2px', background: theme.colors.borde }} />}
                </div>
                <div style={{ paddingBottom: theme.space.md, minWidth: 0 }}>
                  <span style={{ color: e.color, fontWeight: theme.font.weight.bold, fontSize: theme.font.size.sm }}>{e.etiqueta}</span>
                  <p style={{ margin: 0, fontWeight: theme.font.weight.medium }}>{p.titulo}</p>
                  {p.detalle && <p style={{ margin: 0, color: theme.colors.textoSuave, fontSize: theme.font.size.sm }}>{p.detalle}</p>}
                  {p.estado === 'reintento' && (
                    <p style={{ margin: `${theme.space.xs} 0 0`, color: e.color, fontSize: theme.font.size.sm }}>
                      El sistema no se detiene: busca otra opción por su cuenta.
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      {error && (
        <div role="alert" style={{ ...tarjeta, background: theme.colors.alertaRojaFondo, borderColor: theme.colors.alertaRoja }}>
          <p style={{ margin: `0 0 ${theme.space.sm}`, color: theme.colors.alertaRoja, fontWeight: theme.font.weight.bold }}>
            No pudimos completar la derivación
          </p>
          <p style={{ margin: `0 0 ${theme.space.md}` }}>{error.texto}</p>
          {error.reintentable ? (
            <button type="button" style={botonPrimario} onClick={reintentar}>
              Reintentar
            </button>
          ) : (
            <button type="button" style={botonPrimario} onClick={() => navigate(`/atencion/${paciente.id}`)}>
              Volver a la ficha
            </button>
          )}
        </div>
      )}

      {fin && (
        <>
          <section style={tarjeta} aria-labelledby="titulo-resumen">
            <h2 id="titulo-resumen" style={{ fontSize: theme.font.size.md, margin: `0 0 ${theme.space.sm}` }}>
              Resumen
            </h2>
            <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'max-content minmax(0, 1fr)', gap: `${theme.space.xs} ${theme.space.md}` }}>
              <dt style={{ color: theme.colors.textoSuave }}>Hospital</dt>
              <dd style={{ margin: 0, minWidth: 0 }}>{fin.hospital}</dd>
              <dt style={{ color: theme.colors.textoSuave }}>Hora</dt>
              <dd style={{ margin: 0, minWidth: 0 }}>{hora(fin.hora)}</dd>
              <dt style={{ color: theme.colors.textoSuave }}>Traslado</dt>
              <dd style={{ margin: 0, minWidth: 0 }}>
                {fin.traslado.tipo}, sale a las {horaCorta(fin.traslado.salida)}
              </dd>
              <dt style={{ color: theme.colors.textoSuave }}>Familia</dt>
              <dd style={{ margin: 0, minWidth: 0 }}>
                {paciente.contactoFamiliar.nombre} ({paciente.contactoFamiliar.relacion.toLowerCase()}) avisada
              </dd>
            </dl>
          </section>

          <section style={tarjeta} aria-labelledby="titulo-mensaje">
            <h2 id="titulo-mensaje" style={{ fontSize: theme.font.size.md, margin: `0 0 ${theme.space.sm}` }}>
              Mensaje para {paciente.nombre.split(' ')[0]}
            </h2>
            {editando ? (
              <textarea
                aria-label="Texto del mensaje al paciente"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={12}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: theme.space.sm,
                  borderRadius: theme.radius.md,
                  border: `1px solid ${theme.colors.borde}`,
                  fontFamily: 'inherit',
                  fontSize: theme.font.size.md,
                  lineHeight: theme.font.lineHeight,
                }}
              />
            ) : (
              <div style={{ background: theme.colors.burbuja, borderRadius: theme.radius.md, padding: theme.space.md, whiteSpace: 'pre-wrap' }}>
                {texto}
              </div>
            )}
            <p style={{ color: theme.colors.textoSuave, fontSize: theme.font.size.sm }}>Revísalo antes de enviarlo: decide el profesional.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.sm }}>
              <button type="button" style={boton} onClick={() => setEditando((v) => !v)}>
                {editando ? 'Listo' : 'Editar'}
              </button>
              <button
                type="button"
                style={{
                  ...botonPrimario,
                  ...(texto.trim()
                    ? null
                    : {
                        background: theme.colors.superficieSuave,
                        color: theme.colors.textoSuave,
                        borderColor: theme.colors.borde,
                        cursor: 'not-allowed',
                      }),
                }}
                onClick={aprobar}
                disabled={!texto.trim()}
              >
                Aprobar y enviar
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  )
}
