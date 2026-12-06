import type { ReactNode } from 'react'
import { theme } from '../theme'

export default function Insignia({ tono, children }: { tono: keyof typeof theme.tonos; children: ReactNode }) {
  const t = theme.tonos[tono]
  return (
    <span
      style={{
        display: 'inline-block',
        alignSelf: 'flex-start',
        flexShrink: 0,
        padding: `${theme.space.xs} ${theme.space.sm}`,
        borderRadius: theme.radius.pill,
        background: t.fondo,
        color: t.texto,
        fontSize: theme.font.size.caption,
        fontWeight: theme.font.weight.semibold,
        lineHeight: theme.font.lineHeight,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}
