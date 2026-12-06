import { CircleAlert, TriangleAlert } from 'lucide-react'
import { theme } from '../theme'
import type { Alerta } from '../types'
import Insignia from './Insignia'

const SEVERIDAD = {
  roja: { etiqueta: 'Señal roja', tono: 'rojo', Icono: TriangleAlert },
  amarilla: { etiqueta: 'Señal amarilla', tono: 'naranja', Icono: CircleAlert },
} as const

export default function FilaAlerta({ alerta }: { alerta: Alerta }) {
  const sev = SEVERIDAD[alerta.severidad]
  const t = theme.tonos[sev.tono]
  return (
    <div style={{ display: 'flex', gap: theme.space.fila, padding: theme.space.md, background: t.fondo, color: t.texto }}>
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
