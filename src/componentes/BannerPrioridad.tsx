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
    <div {...entrada()} style={{ display: 'flex', gap: theme.space.fila, padding: theme.space.md, borderRadius: theme.radius.md, background: t.fondo, color: t.texto, ...entrada().style }}>
      <Icono size={theme.icono.xl} aria-hidden="true" style={{ flexShrink: 0 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0 }}>
        <strong style={{ fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold, lineHeight: theme.font.lineHeightTitulo }}>Prioridad {prioridad}</strong>
        {children}
      </div>
    </div>
  )
}
