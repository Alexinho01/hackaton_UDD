import { Children, type HTMLAttributes, type ReactNode } from 'react'
import { theme } from '../theme'

export function Tarjeta({ children }: { children: ReactNode }) {
  return <div style={{ background: theme.colors.superficie, border: `${theme.hairline} solid ${theme.colors.separador}`, borderRadius: theme.radius.md, overflow: 'hidden' }}>{children}</div>
}

interface FilasProps extends HTMLAttributes<HTMLElement> {
  como?: 'div' | 'ul' | 'ol'
}

// Cada hijo es una fila; una regla fina las separa.
export function Filas({ como = 'div', children, ...resto }: FilasProps) {
  const Raiz = como
  const Fila = como === 'div' ? 'div' : 'li'
  return (
    <Raiz {...resto} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {Children.toArray(children).map((hijo, i) => (
        <Fila key={i} style={{ position: 'relative' }}>
          {i > 0 && (
            <span
              aria-hidden="true"
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: theme.hairline, background: theme.colors.separador }}
            />
          )}
          {hijo}
        </Fila>
      ))}
    </Raiz>
  )
}

export function EncabezadoSeccion({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2
      id={id}
      style={{
        margin: `0 0 ${theme.space.sm}`,
        padding: `0 ${theme.space.md}`,
        ...theme.font.etiqueta,
        lineHeight: theme.font.lineHeight,
        color: theme.colors.textoSuave,
      }}
    >
      {children}
    </h2>
  )
}
