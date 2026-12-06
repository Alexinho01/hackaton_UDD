import type { ReactNode } from 'react'
import { CircleAlert, Lightbulb, TriangleAlert } from 'lucide-react'
import { theme } from '../theme'
import type { Alerta } from '../types'
import { Filas, Tarjeta } from './Grupo'
import { entrada } from './estilos'
import Insignia from './Insignia'

const SEVERIDAD = {
  roja: { etiqueta: 'Señal roja', tono: 'rojo', Icono: TriangleAlert },
  amarilla: { etiqueta: 'Señal amarilla', tono: 'naranja', Icono: CircleAlert },
} as const

export default function FilaAlerta({ alerta, indice }: { alerta: Alerta; indice?: number }) {
  const sev = SEVERIDAD[alerta.severidad]
  const t = theme.tonos[sev.tono]
  return (
    <div {...entrada(indice)} style={{ display: 'flex', gap: theme.space.fila, padding: theme.space.md, background: t.fondo, color: t.texto, ...entrada(indice).style }}>
      <sev.Icono size={theme.icono.lg} aria-hidden="true" style={{ flexShrink: 0 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0 }}>
        <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: theme.space.sm, fontSize: theme.font.size.caption, fontWeight: theme.font.weight.semibold }}>
          {sev.etiqueta}
          <Insignia tono="gris">{alerta.fuente === 'regla' ? 'Regla' : 'IA'}</Insignia>
        </span>
        <strong style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>{alerta.senal}</strong>
        <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.texto }}>{alerta.razon}</span>
      </div>
    </div>
  )
}

const ETIQUETA_SUGERENCIA = { roja: 'Evaluar pronto', amarilla: 'Evaluar' } as const

export function FilaSugerencia({ alerta }: { alerta: Alerta }) {
  const t = theme.tonos.azul
  return (
    <div style={{ display: 'flex', gap: theme.space.fila, padding: theme.space.md, background: t.fondo, color: t.texto }}>
      <Lightbulb size={theme.icono.lg} aria-hidden="true" style={{ flexShrink: 0 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0 }}>
        <Insignia tono="azul">{ETIQUETA_SUGERENCIA[alerta.severidad]}</Insignia>
        <strong style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>{alerta.senal}</strong>
        <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.texto }}>{alerta.razon}</span>
      </div>
    </div>
  )
}

/** Lista de sugerencias de IA con su pie; no renderiza nada si no hay. `aviso` va antes del pie. */
export function ListaSugerencias({ alertas, aviso }: { alertas: Alerta[]; aviso?: ReactNode }) {
  if (alertas.length === 0) return null
  return (
    <>
      <Tarjeta>
        <Filas>
          {alertas.map((a, i) => (
            <FilaSugerencia key={`${a.senal}-${i}`} alerta={a} />
          ))}
        </Filas>
      </Tarjeta>
      {aviso}
      <p style={{ margin: 0, fontSize: theme.font.size.footnote, color: theme.colors.textoSuave }}>
        La IA sugiere, no diagnostica. Decide el equipo de salud.
      </p>
    </>
  )
}
