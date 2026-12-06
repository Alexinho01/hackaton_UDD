import type { ReactNode } from 'react'
import { theme } from '../theme'

export default function Insignia({ children }: { tono?: keyof typeof theme.tonos; children: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-block',
        alignSelf: 'flex-start',
        flexShrink: 0,
        padding: `0 ${theme.space.sm}`,
        borderRadius: theme.radius.sm,
        background: theme.colors.superficieSuave,
        color: theme.colors.texto,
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
