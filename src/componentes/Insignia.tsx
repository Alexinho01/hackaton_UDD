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
        padding: `0 ${theme.space.sm}`,
        borderRadius: theme.radius.sm,
        border: `${theme.hairline} solid ${t.texto}`,
        color: t.texto,
        fontFamily: theme.font.mono,
        fontSize: theme.font.size.caption,
        fontWeight: theme.font.weight.medium,
        lineHeight: theme.font.lineHeight,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}
