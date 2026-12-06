import type { CSSProperties } from 'react'
import { theme } from '../theme'

const CON_DERIVACION = ['Dictar', 'Revisar ficha', 'Coordinar derivación', 'Mensaje al paciente']
const SIN_DERIVACION = ['Dictar', 'Revisar ficha', 'Indicaciones al paciente']

const soloLectores: CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
}

export default function PasosFlujo({ paso, conDerivacion }: { paso: number; conDerivacion: boolean }) {
  const nombres = conDerivacion ? CON_DERIVACION : SIN_DERIVACION
  return (
    <nav aria-label="Pasos de la atención" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.sm, margin: `0 0 ${theme.space.md}` }}>
      <p style={{ margin: 0, fontSize: theme.font.size.callout, fontWeight: theme.font.weight.semibold, color: theme.colors.textoSuave }}>
        Paso {paso} de {nombres.length} · {nombres[paso - 1]}
      </p>
      <ol style={{ display: 'flex', gap: theme.space.xs, margin: 0, padding: 0, listStyle: 'none' }}>
        {nombres.map((nombre, i) => (
          <li
            key={nombre}
            aria-current={i + 1 === paso ? 'step' : undefined}
            style={{
              position: 'relative',
              flex: 1,
              height: theme.space.sm,
              borderRadius: theme.radius.pill,
              background: i + 1 <= paso ? theme.colors.primario : theme.colors.superficieSuave,
            }}
          >
            <span style={soloLectores}>{nombre}</span>
          </li>
        ))}
      </ol>
    </nav>
  )
}
