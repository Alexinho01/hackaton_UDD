import type { CSSProperties, ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import Insignia from './Insignia'
import { theme } from '../theme'

interface Atras {
  onClick: () => void
  texto?: string
  // Sin texto visible el botón necesita nombre accesible.
  etiqueta?: string
}

interface Props {
  titulo?: string
  subtitulo?: string
  atras?: Atras
  rol?: string
  pie?: ReactNode
  children: ReactNode
}

const translucida: CSSProperties = {
  background: theme.colors.barra,
  backdropFilter: theme.blurBarra,
  WebkitBackdropFilter: theme.blurBarra,
}

export default function Pantalla({ titulo, subtitulo, atras, rol, pie, children }: Props) {
  return (
    <main style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 1, paddingTop: 'env(safe-area-inset-top)', ...translucida }}>
        <div style={{ minHeight: theme.touchMin, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.sm, padding: `0 ${theme.space.md}` }}>
          {atras && (
            <button
              type="button"
              className="pulsable"
              onClick={atras.onClick}
              aria-label={atras.etiqueta}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: theme.space.xs,
                minHeight: theme.touchMin,
                minWidth: theme.touchMin,
                padding: 0,
                border: 0,
                background: 'none',
                color: theme.colors.primario,
                fontFamily: 'inherit',
                fontSize: theme.font.size.body,
                cursor: 'pointer',
              }}
            >
              <ChevronLeft size={theme.icono.xl} aria-hidden="true" />
              {atras.texto}
            </button>
          )}
          {rol && <span style={{ marginLeft: 'auto' }}><Insignia tono="gris">{rol}</Insignia></span>}
        </div>
      </div>

      <div style={{ flex: 1, padding: `0 ${theme.space.md} ${theme.space.lg}` }}>
        {titulo && (
          <header style={{ margin: `0 0 ${theme.space.md}` }}>
            <h1 style={{ margin: 0, fontSize: theme.font.size.largeTitle, fontWeight: theme.font.weight.bold, lineHeight: theme.font.lineHeightTitulo }}>
              {titulo}
            </h1>
            {subtitulo && <p style={{ margin: `${theme.space.xs} 0 0`, fontSize: theme.font.size.body, color: theme.colors.textoSuave }}>{subtitulo}</p>}
          </header>
        )}
        {children}
      </div>

      {pie && (
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space.sm,
            padding: `${theme.space.fila} ${theme.space.md} max(${theme.space.fila}, env(safe-area-inset-bottom))`,
            borderTop: `${theme.hairline} solid ${theme.colors.separador}`,
            ...translucida,
          }}
        >
          {pie}
        </div>
      )}
    </main>
  )
}
