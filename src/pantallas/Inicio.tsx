import type { CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { Stethoscope } from 'lucide-react'
import Boton from '../componentes/Boton'
import { useEstado } from '../estado/contexto'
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
  fontSize: theme.font.size.md,
}

const textoCentrado: CSSProperties = {
  margin: 0,
  padding: theme.space.lg,
  textAlign: 'center',
  color: theme.colors.textoSuave,
  fontSize: theme.font.size.md,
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
        <h1 style={{ margin: 0, fontSize: theme.font.size.xl, lineHeight: theme.font.lineHeight }}>Posta Rural Las Palmas</h1>
        <p style={{ margin: 0, color: theme.colors.textoSuave, fontSize: theme.font.size.md }}>Pacientes de hoy</p>
      </header>

      {/* Única entrada a la bandeja: sin esto solo se llega escribiendo la URL. */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: theme.space.md }}>
        <Boton variante="secundario" onClick={() => navigate('/bandeja')}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: theme.space.sm }}>
            <Stethoscope size={20} aria-hidden="true" />
            Bandeja del médico
          </span>
        </Boton>
      </div>

      {error && <p role="alert" style={aviso}>{error}</p>}

      {filas.length === 0 ? (
        <p style={textoCentrado}>No hay pacientes cargados en esta posta</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
          {filas.map(({ paciente, estado, motivo }) => (
            <li key={paciente.id}>
              <button
                type="button"
                onClick={() => navigate(`/atencion/${paciente.id}`)}
                style={{
                  width: '100%',
                  minHeight: theme.touchMin,
                  display: 'flex',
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
                <span style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0 }}>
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
