import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import Boton from '../componentes/Boton'
import { useEstado } from '../estado/contexto'
import redSalud from '../../data/red-salud.json'
import { theme } from '../theme'

type EstadoPaciente = 'sin_atender' | 'atendido' | 'derivado'

const INSIGNIAS: Record<EstadoPaciente, { etiqueta: string; fondo: string; orden: number }> = {
  sin_atender: { etiqueta: 'Sin atender', fondo: theme.colors.superficieSuave, orden: 0 },
  atendido: { etiqueta: 'Atendido', fondo: theme.colors.okFondo, orden: 1 },
  derivado: { etiqueta: 'Derivado', fondo: theme.colors.primarioSuave, orden: 2 },
}

const aviso: CSSProperties = {
  margin: `0 0 ${theme.space.md}`,
  padding: theme.space.md,
  borderRadius: theme.radius.md,
  background: theme.colors.alertaAmarillaFondo,
  color: theme.colors.alertaAmarilla,
  border: `1px solid ${theme.colors.alertaAmarilla}`,
  fontSize: theme.font.size.md,
}

const textoCentrado: CSSProperties = {
  margin: 0,
  padding: theme.space.lg,
  textAlign: 'center',
  color: theme.colors.texto,
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.bold,
  background: theme.colors.superficie,
  border: `1px solid ${theme.colors.borde}`,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadow.card,
}

export default function Inicio() {
  const navigate = useNavigate()
  const { pacientes, fichas, derivaciones, error } = useEstado()

  const filas = pacientes
    .map((paciente) => {
      const estado: EstadoPaciente = derivaciones[paciente.id] ? 'derivado' : fichas[paciente.id] ? 'atendido' : 'sin_atender'
      return { paciente, estado, motivo: fichas[paciente.id]?.motivoConsulta }
    })
    .sort((a, b) => INSIGNIAS[a.estado].orden - INSIGNIAS[b.estado].orden)

  return (
    <main style={{ maxWidth: theme.anchoMax, margin: '0 auto' }}>
      <header style={{ marginBottom: theme.space.lg }}>
        <h1 style={{ margin: 0, fontSize: theme.font.size.xl, lineHeight: theme.font.lineHeight }}>{redSalud.posta.nombre}</h1>
        <p style={{ margin: 0, color: theme.colors.textoSuave, fontSize: theme.font.size.md }}>Pacientes de hoy</p>
        <div style={{ marginTop: theme.space.md }}>
          <Boton variante="secundario" ancho="completo" onClick={() => navigate('/bandeja')}>
            Ver bandeja del hospital
          </Boton>
        </div>
      </header>

      {error && <p role="alert" style={aviso}>{error}</p>}

      {filas.length === 0 ? (
        <p style={textoCentrado}>No hay pacientes cargados en este centro de salud</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
          {filas.map(({ paciente, estado, motivo }) => (
            <li key={paciente.id}>
              <button
                type="button"
                onClick={() => navigate(`/atencion/${paciente.id}`)}
                style={{
                  boxSizing: 'border-box',
                  width: '100%',
                  maxWidth: '100%',
                  minHeight: theme.touchMin,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: theme.space.md,
                  padding: theme.space.md,
                  textAlign: 'left',
                  fontFamily: 'inherit',
                  color: theme.colors.texto,
                  background: theme.colors.superficie,
                  border: `1px solid ${theme.colors.borde}`,
                  borderRadius: theme.radius.md,
                  boxShadow: theme.shadow.card,
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0, flex: '1 1 12rem' }}>
                  <span style={{ fontSize: theme.font.size.lg, fontWeight: theme.font.weight.bold }}>{paciente.nombre}</span>
                  <span style={{ fontSize: theme.font.size.md, color: theme.colors.textoSuave }}>
                    {paciente.edad} años · {paciente.localidad}
                  </span>
                  {motivo && <span style={{ fontSize: theme.font.size.md }}>{motivo}</span>}
                </span>
                <span
                  style={{
                    flexShrink: 0,
                    padding: `${theme.space.xs} ${theme.space.sm}`,
                    borderRadius: theme.radius.pill,
                    background: INSIGNIAS[estado].fondo,
                    color: theme.colors.texto,
                    fontSize: theme.font.size.sm,
                    fontWeight: theme.font.weight.medium,
                  }}
                >
                  {INSIGNIAS[estado].etiqueta}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
