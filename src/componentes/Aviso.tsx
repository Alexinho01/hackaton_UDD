import type { CSSProperties, HTMLAttributes } from 'react'
import { theme } from '../theme'

interface AvisoProps extends HTMLAttributes<HTMLDivElement> {
  tono: keyof typeof theme.tonos
}

export default function Aviso({ tono, style, ...resto }: AvisoProps) {
  const t = theme.tonos[tono]
  return (
    <div
      {...resto}
      style={{
        padding: theme.space.md,
        borderRadius: theme.radius.md,
        border: `${theme.hairline} solid ${t.borde}`,
        background: theme.colors.superficie,
        color: theme.colors.texto,
        fontSize: theme.font.size.callout,
        lineHeight: theme.font.lineHeight,
        ...style,
      }}
    />
  )
}

const panel: CSSProperties = {
  padding: theme.space.lg,
  textAlign: 'center',
  background: theme.colors.superficie,
  border: `${theme.hairline} solid ${theme.colors.separador}`,
  borderRadius: theme.radius.md,
  color: theme.colors.texto,
  fontSize: theme.font.size.body,
  fontWeight: theme.font.weight.medium,
  lineHeight: theme.font.lineHeight,
}

// Para cargando y vacío: tarjeta blanca centrada.
export function PanelEstado({ style, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return <div {...resto} style={{ ...panel, ...style }} />
}
