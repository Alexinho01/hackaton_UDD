import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import Boton from '../componentes/Boton'
import datosPacientes from '../../data/pacientes.json'
import { theme } from '../theme'
import { CLAVE_CACHE } from '../estado/contexto'
import type { Derivacion, Paciente, Prioridad, SignosVitales } from '../types'

const pacientes = datosPacientes as Paciente[]
const REFRESCO_MS = 10_000

const PRIORIDADES: Record<Prioridad, { etiqueta: string; color: string; fondo: string }> = {
  alta: { etiqueta: 'Alta', color: theme.colors.alertaRoja, fondo: theme.colors.alertaRojaFondo },
  media: { etiqueta: 'Media', color: theme.colors.alertaAmarilla, fondo: theme.colors.alertaAmarillaFondo },
  baja: { etiqueta: 'Baja', color: theme.colors.ok, fondo: theme.colors.okFondo },
}

const formatoHora = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const texto: CSSProperties = { margin: 0, fontSize: theme.font.size.sm }
const suave: CSSProperties = { ...texto, color: theme.colors.textoSuave }
const aviso: CSSProperties = {
  margin: `0 0 ${theme.space.md}`,
  padding: theme.space.md,
  borderRadius: theme.radius.md,
  background: theme.colors.alertaAmarillaFondo,
  color: theme.colors.alertaAmarilla,
  border: `1px solid ${theme.colors.alertaAmarilla}`,
  fontSize: theme.font.size.md,
}
const centrado: CSSProperties = {
  margin: 0,
  padding: theme.space.lg,
  textAlign: 'center',
  color: theme.colors.texto,
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.medium,
  background: theme.colors.superficie,
  border: `1px solid ${theme.colors.borde}`,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadow.card,
}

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

function Insignia({ prioridad }: { prioridad: Prioridad }) {
  const p = PRIORIDADES[prioridad]
  return (
    <span
      style={{
        padding: `${theme.space.xs} ${theme.space.sm}`,
        borderRadius: theme.radius.pill,
        background: p.fondo,
        color: p.color,
        fontSize: theme.font.size.sm,
        fontWeight: theme.font.weight.bold,
      }}
    >
      Prioridad {p.etiqueta.toLowerCase()}
    </span>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: theme.space.md }}>
      <h3 style={{ ...suave, fontWeight: theme.font.weight.bold }}>{titulo}</h3>
      {children}
    </div>
  )
}

function Tarjeta({ d }: { d: Derivacion }) {
  const [abierta, setAbierta] = useState(false)
  const { ficha } = d
  const paciente = pacientes.find((p) => p.id === ficha.pacienteId)
  const rojas = ficha.alertas.filter((a) => a.severidad === 'roja')
  const signos = signosEnTexto(ficha.signos)
  const panel = `detalle-${d.id}`

  return (
    <li
      style={{
        listStyle: 'none',
        background: theme.colors.superficie,
        border: `1px solid ${theme.colors.borde}`,
        borderRadius: theme.radius.md,
        boxShadow: theme.shadow.card,
      }}
    >
      <button
        type="button"
        aria-expanded={abierta}
        aria-controls={panel}
        onClick={() => setAbierta((v) => !v)}
        style={{
          boxSizing: 'border-box',
          display: 'block',
          width: '100%',
          maxWidth: '100%',
          minHeight: theme.touchMin,
          padding: theme.space.md,
          border: 0,
          borderRadius: abierta ? `${theme.radius.md} ${theme.radius.md} 0 0` : theme.radius.md,
          background: 'transparent',
          color: 'inherit',
          font: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        <Insignia prioridad={ficha.sugerencia.prioridad} />
        <p style={{ ...texto, marginTop: theme.space.sm, fontSize: theme.font.size.md, fontWeight: theme.font.weight.bold }}>
          {paciente ? `${paciente.nombre}, ${paciente.edad} años` : ficha.pacienteId}
        </p>
        <p style={texto}>{ficha.motivoConsulta}</p>
        <p style={suave}>
          {d.hospital} · llega {formatoHora.format(new Date(d.hora))}
        </p>
        {rojas.length > 0 && (
          <p style={{ ...texto, marginTop: theme.space.sm, color: theme.colors.alertaRoja, fontWeight: theme.font.weight.medium }}>
            Alertas: {rojas.map((a) => a.senal).join(', ')}
          </p>
        )}
        <p style={{ ...suave, marginTop: theme.space.sm, color: theme.colors.primario, fontWeight: theme.font.weight.bold }}>
          {abierta ? 'Ocultar detalle' : 'Ver detalle'}
        </p>
      </button>

      {abierta && (
        <div id={panel} style={{ padding: `0 ${theme.space.md} ${theme.space.md}`, borderTop: `1px solid ${theme.colors.borde}` }}>
          <Seccion titulo="Signos vitales">
            <p style={texto}>{signos.length ? signos.join(' · ') : 'Sin signos registrados'}</p>
          </Seccion>
          <Seccion titulo="Síntomas">
            <p style={texto}>{ficha.sintomas.length ? ficha.sintomas.join(', ') : 'Sin síntomas registrados'}</p>
          </Seccion>
          <Seccion titulo="Medicamentos actuales">
            <p style={texto}>{ficha.medicamentosActuales.length ? ficha.medicamentosActuales.join(', ') : 'Ninguno'}</p>
          </Seccion>
          <Seccion titulo="Alertas">
            {ficha.alertas.length === 0 ? (
              <p style={texto}>Sin alertas</p>
            ) : (
              <ul style={{ margin: 0, padding: 0, display: 'grid', gap: theme.space.sm }}>
                {ficha.alertas.map((a) => {
                  const roja = a.severidad === 'roja'
                  return (
                    <li
                      key={`${a.senal}-${a.fuente}`}
                      style={{
                        listStyle: 'none',
                        padding: theme.space.sm,
                        borderRadius: theme.radius.sm,
                        background: roja ? theme.colors.alertaRojaFondo : theme.colors.alertaAmarillaFondo,
                        color: roja ? theme.colors.alertaRoja : theme.colors.alertaAmarilla,
                        fontSize: theme.font.size.sm,
                      }}
                    >
                      <strong>{a.senal}</strong> ({a.fuente === 'regla' ? 'regla' : 'IA'}): {a.razon}
                    </li>
                  )
                })}
              </ul>
            )}
          </Seccion>
          <Seccion titulo={`Sugerencia: ${ficha.sugerencia.especialidad}`}>
            <p style={texto}>{ficha.sugerencia.justificacion}</p>
          </Seccion>
          <Seccion titulo="Traslado">
            <p style={texto}>
              {d.traslado.tipo}, salida {formatoHora.format(new Date(d.traslado.salida))}
            </p>
          </Seccion>
        </div>
      )}
    </li>
  )
}

export default function Bandeja() {
  const navigate = useNavigate()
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
      location.assign('/')
    } catch {
      setFalloReinicio(true)
      setReiniciando(false)
    }
  }

  const conteo = (p: Prioridad) => lista?.filter((d) => d.ficha.sugerencia.prioridad === p).length ?? 0

  return (
    <main style={{ maxWidth: theme.anchoMax, margin: '0 auto' }}>
      <div style={{ marginBottom: theme.space.md }}>
        <Boton variante="secundario" onClick={() => navigate('/')}>Volver al inicio</Boton>
      </div>
      <h1 style={{ margin: `0 0 ${theme.space.md}`, fontSize: theme.font.size.xl }}>Derivaciones recibidas</h1>

      {lista && (
        <div style={{ display: 'flex', gap: theme.space.sm, flexWrap: 'wrap', marginBottom: theme.space.md }}>
          {(Object.keys(PRIORIDADES) as Prioridad[]).map((p) => (
            <span
              key={p}
              style={{
                padding: `${theme.space.sm} ${theme.space.md}`,
                borderRadius: theme.radius.pill,
                background: PRIORIDADES[p].fondo,
                color: PRIORIDADES[p].color,
                fontSize: theme.font.size.sm,
                fontWeight: theme.font.weight.bold,
              }}
            >
              {PRIORIDADES[p].etiqueta}: {conteo(p)}
            </span>
          ))}
        </div>
      )}

      <div style={{ marginBottom: theme.space.md }}>
        <Boton variante="secundario" onClick={() => void cargar()}>
          Actualizar
        </Boton>
      </div>

      {lista && fallo && (
        <p role="status" style={aviso}>
          No pudimos actualizar. Mostramos la última lista recibida.
        </p>
      )}

      {lista === null && !fallo && (
        <p role="status" aria-busy="true" style={centrado}>
          Cargando derivaciones…
        </p>
      )}

      {lista === null && fallo && (
        <div role="alert" style={{ ...aviso, background: theme.colors.alertaRojaFondo, color: theme.colors.alertaRoja, border: `1px solid ${theme.colors.alertaRoja}` }}>
          <p style={{ ...texto, marginBottom: theme.space.md, fontSize: theme.font.size.md, fontWeight: theme.font.weight.bold }}>No pudimos cargar las derivaciones.</p>
          <Boton variante="peligro" onClick={() => void cargar()}>
            Reintentar
          </Boton>
        </div>
      )}

      {lista?.length === 0 && (
        <p style={centrado}>Todavía no llegan derivaciones. Aparecerán aquí apenas un centro de salud derive a un paciente.</p>
      )}

      {lista && lista.length > 0 && (
        <ul style={{ margin: 0, padding: 0, display: 'grid', gap: theme.space.md }}>
          {lista.map((d) => (
            <Tarjeta key={d.id} d={d} />
          ))}
        </ul>
      )}

      <div style={{ marginTop: theme.space.xl }}>
        {falloReinicio && (
          <p role="alert" style={{ ...texto, marginBottom: theme.space.sm, color: theme.colors.alertaRoja }}>
            No pudimos reiniciar la demo. Inténtalo de nuevo.
          </p>
        )}
        <Boton variante="peligro" disabled={reiniciando} onClick={() => void reiniciar()}>
          {reiniciando ? 'Reiniciando…' : 'Reiniciar demo'}
        </Boton>
      </div>
    </main>
  )
}
