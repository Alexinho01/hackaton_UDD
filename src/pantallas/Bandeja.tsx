import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useVolver } from '../estado/useVolver'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import Boton from '../componentes/Boton'
import FilaAlerta, { ListaSugerencias } from '../componentes/FilaAlerta'
import { Filas, Tarjeta } from '../componentes/Grupo'
import Insignia from '../componentes/Insignia'
import Pantalla from '../componentes/Pantalla'
import datosPacientes from '../../data/pacientes.json'
import { theme } from '../theme'
import { PREFIJO_BORRADOR } from '../estado/borrador'
import { CLAVE_CACHE, CLAVE_INSCRITOS } from '../estado/contexto'
import type { Derivacion, Paciente, Prioridad, SignosVitales } from '../types'

const pacientes = datosPacientes as Paciente[]
const REFRESCO_MS = 10_000

const PRIORIDADES: Record<Prioridad, { etiqueta: string }> = {
  alta: { etiqueta: 'Alta' },
  media: { etiqueta: 'Media' },
  baja: { etiqueta: 'Baja' },
}

const formatoHora = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const texto: CSSProperties = { margin: 0, fontSize: theme.font.size.subhead }
const suave: CSSProperties = { ...texto, color: theme.colors.textoSuave }

function signosEnTexto(s: SignosVitales): string[] {
  const filas: string[] = []
  if (s.paSistolica !== undefined && s.paDiastolica !== undefined) filas.push(`PA ${s.paSistolica}/${s.paDiastolica}`)
  if (s.fc !== undefined) filas.push(`FC ${s.fc} lpm`)
  if (s.fr !== undefined) filas.push(`FR ${s.fr} rpm`)
  if (s.temperatura !== undefined) filas.push(`Temp. ${s.temperatura} °C`)
  if (s.satO2 !== undefined) filas.push(`SatO2 ${s.satO2} %`)
  if (s.glicemia !== undefined) filas.push(`Glicemia ${s.glicemia} mg/dL`)
  return filas
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div style={{ marginTop: theme.space.md }}>
      <h2
        style={{
          margin: `0 0 ${theme.space.xs}`,
          fontSize: theme.font.size.footnote,
          fontWeight: theme.font.weight.normal,
          textTransform: 'uppercase',
          color: theme.colors.textoSuave,
        }}
      >
        {titulo}
      </h2>
      {children}
    </div>
  )
}

function FilaDerivacion({ d }: { d: Derivacion }) {
  const [abierta, setAbierta] = useState(false)
  const { ficha } = d
  const paciente = pacientes.find((p) => p.id === ficha.pacienteId) ?? ficha.paciente
  const senales = ficha.alertas.filter((a) => a.fuente === 'regla')
  const sugerenciasIA = ficha.alertas.filter((a) => a.fuente === 'ia')
  const rojas = senales.filter((a) => a.severidad === 'roja')
  const signos = signosEnTexto(ficha.signos)
  const panel = `detalle-${d.id}`
  const prioridad = ficha.sugerencia.prioridad

  return (
    <div>
      <button
        type="button"
        className="pulsable"
        aria-expanded={abierta}
        aria-controls={panel}
        onClick={() => setAbierta((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: theme.space.fila,
          width: '100%',
          minHeight: theme.touchMin,
          padding: theme.space.md,
          border: 0,
          background: 'transparent',
          color: 'inherit',
          font: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        <span style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0, flex: 1 }}>
          <Insignia tono={theme.tonoPrioridad[prioridad]}>Prioridad {PRIORIDADES[prioridad].etiqueta.toLowerCase()}</Insignia>
          <span style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>
            {paciente ? `${paciente.nombre}, ${paciente.edad} años` : ficha.pacienteId}
          </span>
          <span style={texto}>{ficha.motivoConsulta}</span>
          <span style={{ ...suave, fontSize: theme.font.size.footnote }}>
            {d.hospital} · llega {formatoHora.format(new Date(d.hora))}
          </span>
          {rojas.length > 0 && (
            <span style={{ ...texto, color: theme.tonos.rojo.texto, fontWeight: theme.font.weight.medium }}>
              Señales: {rojas.map((a) => a.senal).join(', ')}
            </span>
          )}
          <span style={{ ...texto, color: theme.tonos.azul.texto, fontWeight: theme.font.weight.semibold }}>
            {abierta ? 'Ocultar detalle' : 'Ver detalle'}
          </span>
        </span>
        <ChevronRight
          className="giro"
          size={theme.icono.md}
          aria-hidden="true"
          color={theme.colors.bordeCampo}
          style={{ flexShrink: 0, transform: abierta ? 'rotate(90deg)' : 'none' }}
        />
      </button>

      {abierta && (
        <div id={panel} style={{ padding: `0 ${theme.space.md} ${theme.space.md}` }}>
          <Seccion titulo="Signos vitales">
            <p style={texto}>{signos.length ? signos.join(' · ') : 'Sin signos registrados'}</p>
          </Seccion>
          <Seccion titulo="Síntomas">
            <p style={texto}>{ficha.sintomas.length ? ficha.sintomas.join(', ') : 'Sin síntomas registrados'}</p>
          </Seccion>
          <Seccion titulo="Medicamentos actuales">
            <p style={texto}>{ficha.medicamentosActuales.length ? ficha.medicamentosActuales.join(', ') : 'Ninguno'}</p>
          </Seccion>
          <Seccion titulo="Señales de alarma">
            {senales.length === 0 ? (
              <p style={texto}>{ficha.sugerencia?.derivar ? 'Ninguna regla fija se activó; la prioridad la sugirió la IA' : 'Sin señales de alarma'}</p>
            ) : (
              <Tarjeta>
                <Filas como="ul">
                  {senales.map((a, i) => (
                    <FilaAlerta key={`${a.senal}-${i}`} alerta={a} />
                  ))}
                </Filas>
              </Tarjeta>
            )}
          </Seccion>
          {sugerenciasIA.length > 0 && (
            <Seccion titulo="Sugerencias de la IA para el médico">
              <ListaSugerencias alertas={sugerenciasIA} />
            </Seccion>
          )}
          {d.pasos?.some((p) => p.id === 'decision') ? (
            <Seccion titulo="Derivación decidida por el profesional">
              <p style={texto}>El asistente no sugería derivar; el equipo de salud del centro lo decidió.</p>
            </Seccion>
          ) : (
            // La justificación repite las señales de arriba; al médico le basta la especialidad.
            <Seccion titulo="Especialidad sugerida">
              <p style={texto}>{ficha.sugerencia.especialidad}</p>
            </Seccion>
          )}
          <Seccion titulo="Traslado">
            <p style={texto}>
              {d.traslado.tipo}, salida {formatoHora.format(new Date(d.traslado.salida))}
            </p>
          </Seccion>
        </div>
      )}
    </div>
  )
}

export default function Bandeja() {
  const volver = useVolver('/')
  const desdeListo = (useLocation().state as { desdeListo?: boolean } | null)?.desdeListo === true
  const [lista, setLista] = useState<Derivacion[] | null>(null)
  const [fallo, setFallo] = useState(false)

  const cargar = useCallback(async (señal?: AbortSignal) => {
    try {
      const res = await fetch('/api/derivaciones', { signal: señal })
      if (!res.ok) throw new Error(String(res.status))
      setLista((await res.json()) as Derivacion[])
      setFallo(false)
    } catch {
      if (!señal?.aborted) setFallo(true)
    }
  }, [])

  useEffect(() => {
    const control = new AbortController()
    const inicial = setTimeout(() => void cargar(control.signal), 0)
    const id = setInterval(() => void cargar(control.signal), REFRESCO_MS)
    return () => {
      clearTimeout(inicial)
      clearInterval(id)
      control.abort()
    }
  }, [cargar])

  const [reiniciando, setReiniciando] = useState(false)
  const [falloReinicio, setFalloReinicio] = useState(false)
  const reiniciar = async () => {
    if (!window.confirm('¿Borrar todas las atenciones y derivaciones de la demo?')) return
    setReiniciando(true)
    setFalloReinicio(false)
    try {
      const res = await fetch('/api/reiniciar', { method: 'POST', headers: { 'x-confirmar': 'reiniciar' } })
      if (!res.ok) throw new Error(String(res.status))
      localStorage.removeItem(CLAVE_CACHE)
      localStorage.removeItem(CLAVE_INSCRITOS)
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIJO_BORRADOR)).forEach((k) => localStorage.removeItem(k))
      location.assign('/')
    } catch {
      setFalloReinicio(true)
      setReiniciando(false)
    }
  }

  const conteo = (p: Prioridad) => lista?.filter((d) => d.ficha.sugerencia.prioridad === p).length ?? 0

  return (
    <Pantalla rol="Vista del hospital" titulo="Derivaciones recibidas" atras={{ texto: desdeListo ? 'Volver al resumen' : 'Volver al inicio', onClick: volver }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        {lista && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: theme.space.sm }}>
            {(Object.keys(PRIORIDADES) as Prioridad[]).map((p) => {
              const t = theme.tonos[theme.tonoPrioridad[p]]
              return (
                <span
                  key={p}
                  style={{
                    padding: `${theme.space.fila} ${theme.space.sm}`,
                    borderRadius: theme.radius.sm,
                    border: `${theme.hairline} solid ${t.texto}`,
                    color: t.texto,
                    textAlign: 'center',
                    fontFamily: theme.font.mono,
                    fontSize: theme.font.size.subhead,
                    fontWeight: theme.font.weight.medium,
                  }}
                >
                  {PRIORIDADES[p].etiqueta}: {conteo(p)}
                </span>
              )
            })}
          </div>
        )}

        <Boton variante="secundario" ancho="completo" onClick={() => void cargar()}>
          Actualizar
        </Boton>

        {lista && fallo && (
          <Aviso tono="naranja" role="status">
            No pudimos actualizar. Mostramos la última lista recibida.
          </Aviso>
        )}

        {lista === null && !fallo && (
          <PanelEstado role="status" aria-busy="true" style={{ minHeight: theme.alto.esqueletoLista }}>
            Cargando derivaciones…
          </PanelEstado>
        )}

        {lista === null && fallo && (
          <Aviso tono="rojo" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
            <p style={{ ...texto, fontSize: theme.font.size.callout, fontWeight: theme.font.weight.semibold }}>No pudimos cargar las derivaciones.</p>
            <Boton variante="primario" ancho="completo" onClick={() => void cargar()}>
              Reintentar
            </Boton>
          </Aviso>
        )}

        {lista?.length === 0 && (
          <PanelEstado>Todavía no llegan derivaciones. Aparecerán aquí apenas un centro de salud derive a un paciente.</PanelEstado>
        )}

        {lista && lista.length > 0 && (
          <Tarjeta>
            <Filas como="ul">
              {lista.map((d) => (
                <FilaDerivacion key={d.id} d={d} />
              ))}
            </Filas>
          </Tarjeta>
        )}

        <div style={{ marginTop: theme.space.lg, display: 'flex', flexDirection: 'column', gap: theme.space.sm }}>
          {falloReinicio && (
            <p role="alert" style={{ ...texto, color: theme.tonos.rojo.texto }}>
              No pudimos reiniciar la demo. Inténtalo de nuevo.
            </p>
          )}
          {/* Discreto: queda a la vista durante la demo y no es parte del producto. */}
          <button
            type="button"
            className="pulsable"
            disabled={reiniciando}
            onClick={() => void reiniciar()}
            style={{
              alignSelf: 'center',
              minHeight: theme.touchMin,
              padding: `0 ${theme.space.md}`,
              border: 0,
              background: 'none',
              color: theme.colors.textoSuave,
              fontFamily: 'inherit',
              fontSize: theme.font.size.subhead,
              cursor: reiniciando ? 'not-allowed' : 'pointer',
            }}
          >
            {reiniciando ? 'Reiniciando…' : 'Reiniciar demo'}
          </button>
        </div>
      </div>
    </Pantalla>
  )
}
