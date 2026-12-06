import { ClipboardList, Mic, UserCheck, type LucideIcon } from 'lucide-react'
import Boton from '../componentes/Boton'
import { Filas, Tarjeta } from '../componentes/Grupo'
import Pantalla from '../componentes/Pantalla'
import redSalud from '../../data/red-salud.json'
import { theme } from '../theme'

const PASOS: { Icono: LucideIcon; texto: string }[] = [
  { Icono: Mic, texto: 'Dictas la atención' },
  { Icono: ClipboardList, texto: 'El asistente arma la ficha y marca señales de alarma' },
  { Icono: UserCheck, texto: 'Tú decides y el sistema coordina la derivación' },
]

interface Props {
  onEmpezar: () => void
  onVerHospital: () => void
}

export default function Entrada({ onEmpezar, onVerHospital }: Props) {
  return (
    <Pantalla
      titulo={redSalud.posta.nombre}
      pie={
        <>
          <Boton variante="primario" ancho="completo" onClick={onEmpezar}>Empezar la atención</Boton>
          <Boton variante="secundario" ancho="completo" onClick={onVerHospital}>Ver la vista del hospital</Boton>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.lg }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs }}>
          <p style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold, lineHeight: theme.font.lineHeightTitulo }}>
            No hay médico permanente. El médico llega de ronda cada una a cuatro semanas.
          </p>
          <p style={{ margin: 0, fontSize: theme.font.size.callout, color: theme.colors.textoSuave }}>
            913 de las 1.106 postas rurales de Chile no tienen equipo profesional permanente (Minsal/OPS, 2024).
          </p>
        </div>

        <Tarjeta>
          <Filas como="ol">
            {PASOS.map(({ Icono, texto }) => (
              <div key={texto} style={{ display: 'flex', alignItems: 'center', gap: theme.space.fila, padding: theme.space.md }}>
                <span
                  style={{
                    width: theme.touchMin,
                    height: theme.touchMin,
                    borderRadius: theme.radius.pill,
                    background: theme.tonos.azul.fondo,
                    color: theme.tonos.azul.texto,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icono size={theme.icono.lg} aria-hidden="true" />
                </span>
                <span style={{ fontSize: theme.font.size.body, fontWeight: theme.font.weight.medium }}>{texto}</span>
              </div>
            ))}
          </Filas>
        </Tarjeta>
      </div>
    </Pantalla>
  )
}
