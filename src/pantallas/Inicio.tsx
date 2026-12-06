import { useState, type FormEvent } from 'react'
import { ChevronRight, Mic, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Boton from '../componentes/Boton'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import { EncabezadoSeccion, Filas, Tarjeta } from '../componentes/Grupo'
import Insignia from '../componentes/Insignia'
import Pantalla from '../componentes/Pantalla'
import { useEstado } from '../estado/contexto'
import Entrada from './Entrada'
import { campo } from '../componentes/estilos'
import { formatearRut, limpiarRut, rutValido } from '../estado/rut'
import type { Paciente } from '../types'
import redSalud from '../../data/red-salud.json'
import { theme } from '../theme'

type EstadoPaciente = 'sin_atender' | 'atendido' | 'derivado'

const INSIGNIAS: Record<EstadoPaciente, { etiqueta: string; tono: keyof typeof theme.tonos; orden: number }> = {
  sin_atender: { etiqueta: 'Sin atender', tono: 'gris', orden: 0 },
  atendido: { etiqueta: 'Atendido', tono: 'verde', orden: 1 },
  derivado: { etiqueta: 'Derivado', tono: 'azul', orden: 2 },
}

const CLAVE_ENTRADA = 'entrada-vista'

const fechaDeHoy = () =>
  new Date()
    .toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Santiago' })
    .replace(',', '')
    .replace(/^./, (c) => c.toUpperCase())

const faltan = (n: number) => (n === 0 ? 'No falta ningún paciente' : n === 1 ? 'Falta 1 paciente' : `Faltan ${n} pacientes`)

type Busqueda = { tipo: 'invalido' } | { tipo: 'no_inscrito'; rut: string } | { tipo: 'encontrado'; paciente: Paciente }

function BuscarRut({ pacientes, onAtender, onInscribir }: { pacientes: Paciente[]; onAtender: (id: string) => void; onInscribir: (rut: string) => void }) {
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
            <span style={{ color: theme.colors.texto }}>Para atenderlo, primero hay que inscribirlo en la posta. Toma un minuto: se dictan sus datos.</span>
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
          <span style={{ fontSize: theme.font.size.footnote, textTransform: 'uppercase', color: theme.tonos.verde.texto }}>Inscrito en la posta</span>
          <p style={{ margin: 0, fontSize: theme.font.size.title, fontWeight: theme.font.weight.bold }}>{paciente.nombre}</p>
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
  const { pacientes, fichas, derivaciones, error } = useEstado()
  const [entrada, setEntrada] = useState(() => !sessionStorage.getItem(CLAVE_ENTRADA))
  const salirDeEntrada = (destino?: string) => {
    sessionStorage.setItem(CLAVE_ENTRADA, '1')
    setEntrada(false)
    if (destino) navigate(destino)
  }

  const filas = pacientes
    .map((paciente) => {
      const estado: EstadoPaciente = derivaciones[paciente.id] ? 'derivado' : fichas[paciente.id] ? 'atendido' : 'sin_atender'
      return { paciente, estado, motivo: fichas[paciente.id]?.motivoConsulta }
    })
    .sort((a, b) => INSIGNIAS[a.estado].orden - INSIGNIAS[b.estado].orden)
  const pendientes = filas.filter((f) => f.estado === 'sin_atender').length

  if (entrada) return <Entrada onEmpezar={() => salirDeEntrada()} onVerHospital={() => salirDeEntrada('/bandeja')} />

  return (
    <Pantalla rol="Vista del profesional" titulo={redSalud.posta.nombre} subtitulo={`${fechaDeHoy()} · ${faltan(pendientes)} por atender`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        <BuscarRut pacientes={pacientes} onAtender={(id) => navigate(`/atencion/${id}`)} onInscribir={(rut) => navigate('/inscribir', { state: { rut } })} />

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
                      {paciente.edad} años · RUT {paciente.rut}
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

        <Boton variante="secundario" ancho="completo" onClick={() => navigate('/bandeja')}>
          Vista del hospital: derivaciones recibidas
        </Boton>
        <button
          type="button"
          className="pulsable"
          onClick={() => setEntrada(true)}
          style={{
            alignSelf: 'center',
            minHeight: theme.touchMin,
            padding: `0 ${theme.space.md}`,
            border: 0,
            background: 'none',
            color: theme.colors.primario,
            fontFamily: 'inherit',
            fontSize: theme.font.size.callout,
            cursor: 'pointer',
          }}
        >
          ¿Qué es esto?
        </button>
      </div>
    </Pantalla>
  )
}
