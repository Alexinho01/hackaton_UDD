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
  primario: { background: theme.colors.primario, color: theme.colors.primarioTexto, border: `1px solid ${theme.colors.primario}` },
  secundario: { background: theme.colors.superficie, color: theme.colors.primario, border: `1px solid ${theme.colors.primario}` },
  peligro: { background: theme.colors.alertaRoja, color: theme.colors.primarioTexto, border: `1px solid ${theme.colors.alertaRoja}` },
}

const DESHABILITADO: CSSProperties = {
  background: theme.colors.superficieSuave,
  color: theme.colors.textoSuave,
  border: `1px solid ${theme.colors.borde}`,
  cursor: 'not-allowed',
}

export default function Boton({ children, onClick, variante, disabled = false, type = 'button', ancho = 'auto' }: Props) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        boxSizing: 'border-box',
        maxWidth: '100%',
        minHeight: theme.touchMin,
        minWidth: theme.touchMin,
        width: ancho === 'completo' ? '100%' : 'auto',
        padding: `${theme.space.sm} ${theme.space.md}`,
        borderRadius: theme.radius.md,
        fontFamily: 'inherit',
        fontSize: theme.font.size.md,
        fontWeight: theme.font.weight.bold,
        lineHeight: theme.font.lineHeight,
        textAlign: 'center',
        whiteSpace: 'normal',
        cursor: 'pointer',
        ...VARIANTES[variante],
        ...(disabled ? DESHABILITADO : null),
      }}
    >
      {children}
    </button>
  )
}
