import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'
import { theme } from '../theme'
import { entrada } from './estilos'
import type { Prioridad } from '../types'

// El icono y el texto acompañan al color: la prioridad no puede depender solo de él.
const ICONOS = { alta: TriangleAlert, media: CircleAlert, baja: CircleCheck } as const

export default function BannerPrioridad({ prioridad, children }: { prioridad: Prioridad; children?: ReactNode }) {
  const t = theme.tonos[theme.tonoPrioridad[prioridad]]
  const Icono = ICONOS[prioridad]
  return (
    <div {...entrada()} style={{ display: 'flex', flexDirection: 'column', gap: theme.space.fila, alignItems: 'flex-start', ...entrada().style }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: theme.space.sm,
          padding: `${theme.space.xs} ${theme.space.fila}`,
          borderRadius: theme.radius.sm,
          background: t.texto,
          color: theme.colors.primarioTexto,
          fontSize: theme.font.size.callout,
          fontWeight: theme.font.weight.semibold,
        }}
      >
        <Icono size={theme.icono.md} aria-hidden="true" style={{ flexShrink: 0 }} />
        Prioridad {prioridad}
      </div>
      {children && <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0, color: theme.colors.texto }}>{children}</div>}
    </div>
  )
}
