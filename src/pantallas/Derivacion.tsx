import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Ambulance, CalendarCheck, Check, FileText, LoaderCircle, MessageCircle, Phone, RotateCcw, X, type LucideIcon } from 'lucide-react'
import { theme } from '../theme'
import type { Derivacion as DerivacionT, PasoDerivacion } from '../types'
import { useEstado } from '../estado/contexto'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import Boton from '../componentes/Boton'
import { EncabezadoSeccion, Filas, Tarjeta } from '../componentes/Grupo'
import PasosFlujo from '../componentes/PasosFlujo'
import BannerPrioridad from '../componentes/BannerPrioridad'
import Pantalla from '../componentes/Pantalla'
import { campo } from '../componentes/estilos'

const ESTADOS: Record<PasoDerivacion['estado'], { etiqueta: string; tono: keyof typeof theme.tonos; Icono: LucideIcon }> = {
  en_curso: { etiqueta: 'En curso', tono: 'azul', Icono: LoaderCircle },
  ok: { etiqueta: 'Listo', tono: 'verde', Icono: Check },
  reintento: { etiqueta: 'Reintento', tono: 'naranja', Icono: RotateCcw },
  error: { etiqueta: 'Error', tono: 'rojo', Icono: X },
}

const hora = (iso: string) =>
  new Date(iso).toLocaleString('es-CL', { weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' })
const horaCorta = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' })

const resumenPlegable: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  minHeight: theme.touchMin,
  color: theme.colors.primario,
  fontSize: theme.font.size.callout,
  fontWeight: theme.font.weight.medium,
  cursor: 'pointer',
}

export default function Derivacion() {
  const navigate = useNavigate()
  // La ruta trae el pacienteId: Atención guarda la ficha en el estado y acá se lee de ahí.
  const { id = '' } = useParams()
  const { obtenerPaciente, obtenerFicha, obtenerDerivacion, guardarDerivacion, cargando: cargandoEstado } = useEstado()
  const paciente = obtenerPaciente(id)
  const ficha = obtenerFicha(id)
  // Recargar o abrir la URL de una derivación ya enviada no debe coordinarla otra vez.
  const previa = obtenerDerivacion(id)
  const yaEnviada = !!ficha && !!previa?.mensajePaciente.aprobado && previa.ficha.transcripcion === ficha.transcripcion
  const [pasos, setPasos] = useState<PasoDerivacion[]>([])
  const [fin, setFin] = useState<DerivacionT | null>(null)
  const [error, setError] = useState<{ texto: string; reintentable: boolean } | null>(null)
  const [intento, setIntento] = useState(0)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const inicio = useRef(0)
  const [segundos, setSegundos] = useState<number | null>(null)

  useEffect(() => {
    // El abort evita que StrictMode deje dos lecturas del stream escribiendo el mismo estado.
    if (cargandoEstado || !paciente || !ficha || yaEnviada) return
    const ctl = new AbortController()
    inicio.current = Date.now()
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
        let terminado = false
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
              terminado = true
              setFin(ev.fin)
              setSegundos(Math.max(1, Math.round((Date.now() - inicio.current) / 1000)))
              setTexto(ev.fin.mensajePaciente.texto)
            }
            if (ev.error) {
              terminado = true
              setError({ texto: ev.error, reintentable: true })
            }
          }
        }
        if (!terminado && !ctl.signal.aborted) setError({ texto: 'La conexión se cortó antes de terminar', reintentable: true })
      } catch (e) {
        if (!ctl.signal.aborted) setError({ texto: (e as Error).message, reintentable: true })
      }
    })()
    return () => ctl.abort()
  }, [intento, paciente, ficha, cargandoEstado, yaEnviada])

  const reintentar = () => {
    setPasos([])
    setFin(null)
    setError(null)
    setIntento((n) => n + 1)
  }
  const aprobando = useRef(false)
  const [enviando, setEnviando] = useState(false)
  const aprobar = () => {
    if (!fin || !paciente || aprobando.current) return
    aprobando.current = true
    setEnviando(true)
    guardarDerivacion(paciente.id, { ...fin, mensajePaciente: { texto, aprobado: true } })
    navigate(`/listo/${paciente.id}`, { replace: true })
  }

  const atras = { texto: 'Volver al inicio', onClick: () => navigate('/', { replace: true }) }

  if (yaEnviada && !fin) return <Navigate to={`/listo/${id}`} replace />

  if (!paciente) {
    return (
      <Pantalla pie={<Boton variante="primario" ancho="completo" onClick={() => navigate('/', { replace: true })}>Volver al inicio</Boton>}>
        <Aviso tono="rojo" role="alert" style={{ fontWeight: theme.font.weight.semibold }}>No encontramos a este paciente</Aviso>
      </Pantalla>
    )
  }
  // Mientras llega el estado todavía no se sabe si hay ficha; decir que no hay manda a redictar
  // una atención que ya existe.
  if (cargandoEstado) {
    return (
      <Pantalla atras={atras}>
        <PanelEstado role="status" aria-busy="true" style={{ minHeight: theme.alto.esqueletoLista }}>Cargando la ficha…</PanelEstado>
      </Pantalla>
    )
  }
  if (!ficha) {
    return (
      <Pantalla
        titulo={paciente.nombre}
        pie={<Boton variante="primario" ancho="completo" onClick={() => navigate(`/atencion/${paciente.id}`)}>Ir a la atención</Boton>}
      >
        <PanelEstado>Todavía no hay una ficha para derivar. Atiende al paciente y vuelve desde ahí.</PanelEstado>
      </Pantalla>
    )
  }

  const prioridad = ficha.sugerencia.prioridad
  const cargando = pasos.length === 0 && !error && !fin
  const sinCupo = pasos.find((p) => p.estado === 'reintento')
  const columna = { display: 'flex', flexDirection: 'column', gap: theme.space.lg } as const
  const subhead = { fontSize: theme.font.size.subhead, color: theme.colors.textoSuave } as const

  // Al terminar, el resumen de arriba ya cuenta lo mismo: la lista completa queda plegada para quien la quiera revisar.
  const plegado = !!fin && !error
  const tarjetaPasos = (
    <Tarjeta>
      <Filas como="ol" aria-live="polite">
        {pasos.map((p) => {
          const interrumpido = !!error && p.estado === 'en_curso'
          const e = interrumpido ? { ...ESTADOS.error, etiqueta: 'No se pudo completar' } : ESTADOS[p.estado]
          const t = theme.tonos[e.tono]
          return (
            <div key={p.id} style={{ display: 'flex', gap: theme.space.fila, padding: theme.space.md }}>
              <span
                style={{
                  width: theme.circulo,
                  height: theme.circulo,
                  borderRadius: theme.radius.pill,
                  border: `${theme.hairline} solid ${t.texto}`,
                  color: t.texto,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <e.Icono size={theme.icono.md} aria-hidden="true" className={p.estado === 'en_curso' && !interrumpido ? 'girando' : undefined} />
              </span>
              <div style={{ minWidth: 0 }}>
                <span style={{ color: t.texto, ...theme.font.etiqueta, fontWeight: theme.font.weight.medium }}>{e.etiqueta}</span>
                <p style={{ margin: 0, fontWeight: theme.font.weight.medium }}>{p.titulo}</p>
                {p.detalle && <p style={{ margin: 0, ...subhead }}>{p.detalle}</p>}
                {p.estado === 'reintento' && (
                  <p style={{ margin: `${theme.space.xs} 0 0`, color: t.texto, fontSize: theme.font.size.subhead }}>
                    El sistema no se detiene: busca otra opción por su cuenta.
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </Filas>
    </Tarjeta>
  )

  return (
    <Pantalla
      rol="Vista del profesional"
      titulo={paciente.nombre}
      subtitulo={[`${paciente.edad} años`, ficha.motivoConsulta].filter(Boolean).join(' · ')}
      atras={atras}
      pie={
        fin && (
          <Boton variante="primario" ancho="completo" disabled={!texto.trim() || enviando} onClick={aprobar}>
            Aprobar y enviar
          </Boton>
        )
      }
    >
      <PasosFlujo paso={3} conDerivacion />
      <div style={columna}>
        <BannerPrioridad prioridad={prioridad}>
          <span style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>{ficha.sugerencia.especialidad}</span>
        </BannerPrioridad>

        {fin && (
          <section aria-labelledby="titulo-hecho">
            <Tarjeta>
              <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md, padding: theme.space.md }}>
                <div>
                  <h2 id="titulo-hecho" style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold }}>
                    Lo que el asistente hizo por ti
                  </h2>
                  <p style={{ margin: `${theme.space.xs} 0 0`, ...subhead }}>
                    {segundos ? `En ${segundos} segundos` : 'Listo'}, sin que tuvieras que llamar a nadie.
                  </p>
                </div>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: theme.space.fila, margin: 0, padding: 0, listStyle: 'none' }}>
                  {[
                    { Icono: CalendarCheck, titulo: `Hora en ${fin.hospital}`, detalle: `${hora(fin.hora)}${sinCupo ? `. ${sinCupo.titulo}: buscó otro hospital` : ''}` },
                    { Icono: Ambulance, titulo: fin.traslado.tipo, detalle: `Sale a las ${horaCorta(fin.traslado.salida)}` },
                    { Icono: Phone, titulo: `Avisó a ${paciente.contactoFamiliar.nombre}`, detalle: `${paciente.contactoFamiliar.relacion}, por WhatsApp` },
                    { Icono: FileText, titulo: 'Envió la ficha al hospital', detalle: `Con prioridad ${prioridad}, para que el médico la vea antes de que llegue` },
                    { Icono: MessageCircle, titulo: 'Escribió el mensaje al paciente', detalle: 'Revísalo abajo antes de enviarlo' },
                  ].map(({ Icono, titulo, detalle }) => (
                    <li key={titulo} style={{ display: 'flex', gap: theme.space.fila, alignItems: 'flex-start' }}>
                      <span style={{ width: theme.circulo, height: theme.circulo, borderRadius: theme.radius.pill, border: `${theme.hairline} solid ${theme.colors.texto}`, color: theme.colors.texto, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                        <Icono size={theme.icono.md} aria-hidden="true" />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: 0, fontWeight: theme.font.weight.semibold }}>{titulo}</p>
                        <p style={{ margin: 0, ...subhead }}>{detalle}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </Tarjeta>
          </section>
        )}

        <section aria-labelledby={plegado ? undefined : 'titulo-pasos'} aria-label={plegado ? 'Paso a paso' : undefined}>
          {!plegado && <EncabezadoSeccion id="titulo-pasos">Coordinando la derivación</EncabezadoSeccion>}
          {cargando && (
            <PanelEstado role="status" aria-busy="true" style={{ minHeight: theme.alto.esqueletoLista }}>
              Preparando la derivación…
            </PanelEstado>
          )}
          {pasos.length > 0 && (
            plegado ? (
              <details>
                <summary className="pulsable" style={resumenPlegable}>Ver el paso a paso ({pasos.length})</summary>
                {tarjetaPasos}
              </details>
            ) : tarjetaPasos
          )}
        </section>

        {error && (
          <Aviso tono="rojo" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
            <p style={{ margin: 0, fontWeight: theme.font.weight.semibold }}>No pudimos completar la derivación</p>
            <p style={{ margin: 0, color: theme.colors.texto }}>{error.texto}</p>
            {error.reintentable ? (
              <Boton variante="primario" ancho="completo" onClick={reintentar}>Reintentar</Boton>
            ) : (
              <Boton variante="primario" ancho="completo" onClick={() => navigate(`/atencion/${paciente.id}`)}>Volver a la ficha</Boton>
            )}
          </Aviso>
        )}

        {fin && (
          <>
            <section aria-labelledby="titulo-mensaje" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.sm }}>
              <EncabezadoSeccion id="titulo-mensaje">Mensaje para {paciente.edad < 15
                  ? `${paciente.contactoFamiliar.nombre.split(' ')[0]} (${paciente.contactoFamiliar.relacion.toLowerCase()} de ${paciente.nombre.split(' ')[0]})`
                  : paciente.nombre.split(' ')[0]}
              </EncabezadoSeccion>
              {editando ? (
                <textarea
                  aria-label="Texto del mensaje al paciente"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  rows={12}
                  style={campo}
                />
              ) : (
                <div style={{ background: theme.colors.superficie, border: `${theme.hairline} solid ${theme.colors.separador}`, borderRadius: theme.radius.md, padding: `${theme.space.fila} ${theme.space.md}`, whiteSpace: 'pre-wrap' }}>
                  {texto}
                </div>
              )}
              <p style={{ margin: 0, padding: `0 ${theme.space.md}`, fontSize: theme.font.size.footnote, color: theme.colors.textoSuave }}>
                Revísalo antes de enviarlo: decide el profesional.
              </p>
              <Boton variante="secundario" ancho="completo" onClick={() => setEditando((v) => !v)}>
                {editando ? 'Listo' : 'Editar'}
              </Boton>
            </section>
          </>
        )}
      </div>
    </Pantalla>
  )
}
