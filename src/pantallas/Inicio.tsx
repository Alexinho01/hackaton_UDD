import { useState, type FormEvent } from 'react'
import { ChevronRight, Mic, Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Boton from '../componentes/Boton'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import { EncabezadoSeccion, Filas, Tarjeta } from '../componentes/Grupo'
import Insignia from '../componentes/Insignia'
import Pantalla from '../componentes/Pantalla'
import { useEstado } from '../estado/contexto'
import { campo } from '../componentes/estilos'
import { useVolver } from '../estado/useVolver'
import { estadoDe, type EstadoPaciente } from '../estado/resumen'
import { formatearRut, limpiarRut, rutValido } from '../estado/rut'
import type { Paciente } from '../types'
import redSalud from '../../data/red-salud.json'
import { theme } from '../theme'

const INSIGNIAS: Record<EstadoPaciente, { etiqueta: string; tono: keyof typeof theme.tonos; orden: number }> = {
  sin_atender: { etiqueta: 'Sin atender', tono: 'gris', orden: 0 },
  atendido: { etiqueta: 'Atendido', tono: 'verde', orden: 1 },
  derivado: { etiqueta: 'Derivado', tono: 'azul', orden: 2 },
}

const fechaDeHoy = () =>
  new Date()
    .toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Santiago' })
    .replace(',', '')
    .replace(/^./, (c) => c.toUpperCase())

const faltan = (n: number) => (n === 0 ? 'No falta ningún paciente' : n === 1 ? 'Falta 1 paciente' : `Faltan ${n} pacientes`)

type Busqueda = { tipo: 'invalido' } | { tipo: 'no_inscrito'; rut: string } | { tipo: 'encontrado'; paciente: Paciente }

function BuscarRut({ pacientes, enfocar, onAtender, onInscribir }: { pacientes: Paciente[]; enfocar: boolean; onAtender: (id: string) => void; onInscribir: (rut: string) => void }) {
  const [rut, setRut] = useState('')
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null)
  const buscar = (e: FormEvent) => {
    e.preventDefault()
    if (!rutValido(rut)) return setBusqueda({ tipo: 'invalido' })
    const paciente = pacientes.find((p) => limpiarRut(p.rut) === limpiarRut(rut))
    setBusqueda(paciente ? { tipo: 'encontrado', paciente } : { tipo: 'no_inscrito', rut: formatearRut(rut) })
  }
  return (
    <section aria-labelledby="titulo-buscar" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
      <Tarjeta>
        <form onSubmit={buscar} style={{ display: 'flex', flexDirection: 'column', gap: theme.space.sm, padding: theme.space.md }}>
          <h2 id="titulo-buscar" style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold }}>¿A quién atiendes?</h2>
          <label htmlFor="rut" style={{ fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>RUT del paciente</label>
          <div style={{ display: 'flex', gap: theme.space.sm }}>
            <input
              id="rut"
              autoFocus={enfocar}
              value={rut}
              onChange={(e) => {
                setRut(formatearRut(e.target.value))
                setBusqueda(null)
              }}
              placeholder="12.345.678-9"
              autoComplete="off"
              enterKeyHint="search"
              aria-invalid={busqueda?.tipo === 'invalido'}
              aria-describedby="resultado-rut"
              style={{ ...campo, flex: 1, minWidth: 0, fontSize: theme.font.size.title3, fontVariantNumeric: 'tabular-nums' }}
            />
            <Boton variante="primario" type="submit" disabled={limpiarRut(rut).length < 2}>
              <Search size={theme.icono.md} aria-label="Buscar" />
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <div id="resultado-rut" aria-live="polite">
        {busqueda?.tipo === 'invalido' && (
          <Aviso tono="rojo" role="alert">Ese RUT no es válido. Revisa el dígito verificador.</Aviso>
        )}
        {busqueda?.tipo === 'no_inscrito' && (
          <Aviso tono="naranja" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs }}>
            <strong>El RUT {busqueda.rut} no está inscrito en {redSalud.posta.nombre}</strong>
            <span style={{ color: theme.colors.texto }}>Para atenderlo, primero hay que inscribirlo en el centro de salud. Toma un minuto: se dictan sus datos.</span>
            <span style={{ marginTop: theme.space.sm }}>
              <Boton variante="primario" ancho="completo" onClick={() => onInscribir(busqueda.rut)}>
                <Mic size={theme.icono.md} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: theme.space.sm }} />
                Inscribir por voz
              </Boton>
            </span>
          </Aviso>
        )}
        {busqueda?.tipo === 'encontrado' && <TarjetaPaciente paciente={busqueda.paciente} onAtender={() => onAtender(busqueda.paciente.id)} />}
      </div>
    </section>
  )
}

function TarjetaPaciente({ paciente, onAtender }: { paciente: Paciente; onAtender: () => void }) {
  return (
    <Tarjeta>
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md, padding: theme.space.md }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs }}>
          <span style={{ fontSize: theme.font.size.footnote, textTransform: 'uppercase', color: theme.tonos.verde.texto }}>Inscrito en el centro</span>
          <p style={{ margin: 0, fontSize: theme.font.size.title, fontWeight: theme.font.weight.semibold, letterSpacing: theme.font.trackingTitulo }}>{paciente.nombre}</p>
          <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>
            {paciente.edad} años · {paciente.localidad}
            {paciente.antecedentes.length > 0 && ` · ${paciente.antecedentes.join(', ')}`}
          </span>
          {paciente.alergias.length > 0 && (
            <span style={{ fontSize: theme.font.size.subhead, fontWeight: theme.font.weight.semibold, color: theme.tonos.rojo.texto }}>
              Alergias: {paciente.alergias.join(', ')}
            </span>
          )}
        </div>
        <Boton variante="primario" ancho="completo" onClick={onAtender}>
          <Mic size={theme.icono.md} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: theme.space.sm }} />
          Atender ahora
        </Boton>
      </div>
    </Tarjeta>
  )
}

export default function Inicio() {
  const navigate = useNavigate()
  const volver = useVolver('/')
  const enfocar = (useLocation().state as { buscarRut?: boolean } | null)?.buscarRut === true
  const { pacientes, fichas, derivaciones, error } = useEstado()

  const filas = pacientes
    .map((paciente) => {
      const estado = estadoDe(paciente.id, fichas, derivaciones)
      return { paciente, estado, motivo: fichas[paciente.id]?.motivoConsulta }
    })
    .sort((a, b) => INSIGNIAS[a.estado].orden - INSIGNIAS[b.estado].orden)
  const pendientes = filas.filter((f) => f.estado === 'sin_atender').length

  return (
    <Pantalla rol="Vista del profesional" titulo="Pacientes" subtitulo={`${fechaDeHoy()} · ${faltan(pendientes)} por atender`} atras={{ onClick: volver, texto: 'Inicio' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        <BuscarRut pacientes={pacientes} enfocar={enfocar} onAtender={(id) => navigate(`/atencion/${id}`)} onInscribir={(rut) => navigate('/inscribir', { state: { rut } })} />

        {error && (
          <Aviso tono="naranja" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
            <p style={{ margin: 0 }}>{error}</p>
            <Boton variante="secundario" ancho="completo" onClick={() => window.location.reload()}>Reintentar</Boton>
          </Aviso>
        )}

        {filas.length === 0 ? (
          <PanelEstado>No hay pacientes cargados en este centro de salud</PanelEstado>
        ) : (
          filas.length > 0 && (
          <section aria-labelledby="titulo-resto">
          <EncabezadoSeccion id="titulo-resto">Agendados hoy</EncabezadoSeccion>
          <Tarjeta>
            <Filas como="ul">
              {filas.map(({ paciente, estado, motivo }) => (
                <button
                  key={paciente.id}
                  type="button"
                  className="pulsable"
                  onClick={() => navigate(`/atencion/${paciente.id}`)}
                  style={{
                    width: '100%',
                    minHeight: theme.touchMin,
                    display: 'flex',
                    alignItems: 'center',
                    gap: theme.space.fila,
                    padding: `${theme.space.fila} ${theme.space.md}`,
                    textAlign: 'left',
                    fontFamily: 'inherit',
                    color: theme.colors.texto,
                    background: 'none',
                    border: 0,
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0, flex: 1 }}>
                    <span style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>{paciente.nombre}</span>
                    <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>
                      {paciente.edad} años · RUT <span style={{ fontFamily: theme.font.mono }}>{paciente.rut}</span>
                    </span>
                    {motivo && <span style={{ fontSize: theme.font.size.subhead }}>{motivo}</span>}
                  </span>
                  <Insignia tono={INSIGNIAS[estado].tono}>{INSIGNIAS[estado].etiqueta}</Insignia>
                  <ChevronRight size={theme.icono.md} aria-hidden="true" color={theme.colors.bordeCampo} style={{ flexShrink: 0 }} />
                </button>
              ))}
            </Filas>
          </Tarjeta>
          </section>
          )
        )}

      </div>
    </Pantalla>
  )
}
