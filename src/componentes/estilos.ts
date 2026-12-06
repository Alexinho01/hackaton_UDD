import type { CSSProperties } from 'react'
import { theme } from '../theme'

export const campo: CSSProperties = {
  width: '100%',
  maxWidth: '100%',
  minWidth: 0,
  minHeight: theme.touchMin,
  padding: `${theme.space.fila} ${theme.space.md}`,
  fontFamily: 'inherit',
  fontSize: theme.font.size.body,
  fontWeight: theme.font.weight.normal,
  lineHeight: theme.font.lineHeight,
  color: theme.colors.texto,
  background: theme.colors.superficie,
  border: `${theme.hairline} solid ${theme.colors.bordeCampo}`,
  borderRadius: theme.radius.md,
}
