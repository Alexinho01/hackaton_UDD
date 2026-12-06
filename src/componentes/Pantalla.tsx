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

// dd·mm·aa en zona de Chile.
const FECHA = () => new Date().toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'America/Santiago' }).replaceAll('-', '·').replaceAll('/', '·')

const barra: CSSProperties = { background: theme.colors.barra }

export default function Pantalla({ titulo, subtitulo, atras, rol, pie, children }: Props) {
  return (
    <main style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 1, paddingTop: 'env(safe-area-inset-top)', borderBottom: `${theme.hairline} solid ${theme.colors.reglaFuerte}`, ...barra }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.sm, padding: `${theme.space.sm} ${theme.space.md} 0` }}>
          <span style={{ ...theme.font.etiqueta, fontWeight: theme.font.weight.medium, color: theme.colors.textoSuave, whiteSpace: 'nowrap' }}>DOCFLOW · {FECHA()}</span>
          {rol && <span style={{ marginLeft: 'auto' }}><Insignia tono="gris">{rol}</Insignia></span>}
        </div>
        <div style={{ minHeight: atras ? theme.touchMin : theme.space.sm, display: 'flex', alignItems: 'center', padding: `0 ${theme.space.md}` }}>
          {atras && (
            <button
              type="button"
              className="pulsable"
              onClick={atras.onClick}
              aria-label={atras.etiqueta}
              style={{
                display: 'inline-flex',
                whiteSpace: 'nowrap',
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
        </div>
      </div>

      <div style={{ flex: 1, padding: `0 ${theme.space.md} ${theme.space.lg}` }}>
        {titulo && (
          <header style={{ margin: `0 0 ${theme.space.md}` }}>
            <h1 style={{ margin: 0, fontSize: theme.font.size.largeTitle, fontWeight: theme.font.weight.semibold, letterSpacing: theme.font.trackingTitulo, lineHeight: theme.font.lineHeightTitulo }}>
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
            ...barra,
          }}
        >
          {pie}
        </div>
      )}
    </main>
  )
}
