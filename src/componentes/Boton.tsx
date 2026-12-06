import type { CSSProperties, ReactNode } from 'react'
import { theme } from '../theme'

type Variante = 'primario' | 'secundario' | 'peligro'

interface Props {
  children: ReactNode
  onClick?: () => void
  variante: Variante
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  ancho?: 'auto' | 'completo'
}

const VARIANTES: Record<Variante, CSSProperties> = {
  primario: { background: theme.colors.primario, color: theme.colors.primarioTexto },
  secundario: { background: 'transparent', color: theme.colors.texto, border: `${theme.hairline} solid ${theme.colors.reglaFuerte}` },
  peligro: { background: 'transparent', color: theme.tonos.rojo.texto, border: `${theme.hairline} solid ${theme.tonos.rojo.texto}` },
}

export default function Boton({ children, onClick, variante, disabled = false, type = 'button', ancho = 'auto' }: Props) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="presionable"
      style={{
        maxWidth: '100%',
        minHeight: theme.botonAlto,
        minWidth: theme.touchMin,
        width: ancho === 'completo' ? '100%' : 'auto',
        padding: `${theme.space.sm} ${theme.space.md}`,
        border: 0,
        borderRadius: theme.radius.boton,
        fontFamily: 'inherit',
        fontSize: theme.font.size.headline,
        fontWeight: theme.font.weight.semibold,
        lineHeight: theme.font.lineHeight,
        textAlign: 'center',
        whiteSpace: 'normal',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        ...VARIANTES[variante],
      }}
    >
      {children}
    </button>
  )
}
