import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Boton from '../componentes/Boton'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import { Filas, Tarjeta } from '../componentes/Grupo'
import Insignia from '../componentes/Insignia'
import Pantalla from '../componentes/Pantalla'
import { useEstado } from '../estado/contexto'
import Entrada from './Entrada'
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
        <p style={{ margin: 0, fontSize: theme.font.size.callout, color: theme.colors.textoSuave }}>
          Toca un paciente y dicta la atención. El asistente arma la ficha, marca señales de alarma y sugiere si derivar; la decisión es del profesional.
        </p>

        {error && (
          <Aviso tono="naranja" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
            <p style={{ margin: 0 }}>{error}</p>
            <Boton variante="secundario" ancho="completo" onClick={() => window.location.reload()}>Reintentar</Boton>
          </Aviso>
        )}

        {filas.length === 0 ? (
          <PanelEstado>No hay pacientes cargados en este centro de salud</PanelEstado>
        ) : (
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
                      {paciente.edad} años · {paciente.localidad}
                    </span>
                    {motivo && <span style={{ fontSize: theme.font.size.subhead }}>{motivo}</span>}
                  </span>
                  <Insignia tono={INSIGNIAS[estado].tono}>{INSIGNIAS[estado].etiqueta}</Insignia>
                  <ChevronRight size={theme.icono.md} aria-hidden="true" color={theme.colors.bordeCampo} style={{ flexShrink: 0 }} />
                </button>
              ))}
            </Filas>
          </Tarjeta>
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
