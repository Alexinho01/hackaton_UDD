import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { theme } from '../theme'
import { useEstado } from '../estado/contexto'
import { PanelEstado } from '../componentes/Aviso'
import Boton from '../componentes/Boton'
import { Tarjeta } from '../componentes/Grupo'
import Pantalla from '../componentes/Pantalla'
import PasosFlujo from '../componentes/PasosFlujo'
import redSalud from '../../data/red-salud.json'

const zona = 'America/Santiago'
const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-CL', { weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: zona })
const horaCorta = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: zona })

function TarjetaActor({ actor, texto, children }: { actor: string; texto: string; children?: ReactNode }) {
  return (
    <Tarjeta>
      <div style={{ display: 'flex', gap: theme.space.fila, padding: theme.space.md }}>
        <span
          style={{
            width: theme.circulo,
            height: theme.circulo,
            borderRadius: theme.radius.pill,
            border: `${theme.hairline} solid ${theme.colors.texto}`,
            color: theme.colors.texto,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <Check size={theme.icono.md} aria-hidden="true" />
        </span>
        <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: theme.space.xs }}>
          <h2 style={{ margin: 0, fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>{actor}</h2>
          <p style={{ margin: 0, fontSize: theme.font.size.callout, color: theme.colors.textoSuave, overflowWrap: 'anywhere' }}>{texto}</p>
          {children && <div style={{ marginTop: theme.space.sm }}>{children}</div>}
        </div>
      </div>
    </Tarjeta>
  )
}

export default function Listo() {
  const navigate = useNavigate()
  const { id = '' } = useParams()
  const { obtenerPaciente, obtenerFicha, obtenerDerivacion, cargando } = useEstado()
  const paciente = obtenerPaciente(id)
  const ficha = obtenerFicha(id)
  const derivacion = obtenerDerivacion(id)
  // "Aprobar y enviar" y este botón comparten lugar en pantalla: un segundo toque del
  // profesional caería acá y lo sacaría del resumen antes de verlo.
  const [tocable, setTocable] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setTocable(true), 600)
    return () => clearTimeout(t)
  }, [])
  const alInicio = (
    <Boton variante="primario" ancho="completo" disabled={!tocable} onClick={() => navigate('/', { replace: true })}>
      {paciente && ficha ? 'Atender al siguiente paciente' : 'Ir al inicio'}
    </Boton>
  )

  if (cargando) {
    return (
      <Pantalla>
        <PanelEstado role="status" aria-busy="true">Cargando el resumen…</PanelEstado>
      </Pantalla>
    )
  }
  if (!paciente || !ficha) {
    return (
      <Pantalla pie={alInicio}>
        <PanelEstado>No hay una atención cerrada para este paciente. Vuelve al inicio para atender o revisar la lista.</PanelEstado>
      </Pantalla>
    )
  }

  const verDesdeListo = (ruta: string) => navigate(ruta, { state: { desdeListo: true } })
  const menor = paciente.edad < 15
  const primerNombre = paciente.nombre.split(' ')[0]
  const familiar = paciente.contactoFamiliar
  const prioridad = ficha.sugerencia.prioridad

  return (
    <Pantalla
      rol="Vista del profesional"
      titulo={derivacion ? 'Derivación enviada' : 'Indicaciones enviadas'}
      subtitulo={`${paciente.nombre} · Prioridad ${prioridad}`}
      pie={alInicio}
    >
      <PasosFlujo paso={derivacion ? 4 : 3} conDerivacion={!!derivacion} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        <TarjetaActor
          actor={menor ? `Adulto responsable de ${primerNombre}` : paciente.nombre}
          texto="Recibió el mensaje y puede escucharlo."
        >
          <Boton variante="secundario" ancho="completo" onClick={() => verDesdeListo(`/paciente/${id}`)}>Ver su celular</Boton>
        </TarjetaActor>

        {derivacion ? (
          <>
            <TarjetaActor
              actor={derivacion.hospital}
              texto={`Recibió la ficha con prioridad ${prioridad}. Hora: ${fechaHora(derivacion.hora)}. Traslado: ${derivacion.traslado.tipo}, sale a las ${horaCorta(derivacion.traslado.salida)}.`}
            >
              <Boton variante="secundario" ancho="completo" onClick={() => verDesdeListo('/bandeja')}>Ver bandeja del hospital</Boton>
            </TarjetaActor>
            {!menor && (
              <TarjetaActor actor={familiar.nombre} texto={`${familiar.relacion} de ${primerNombre}. Recibió el aviso de la derivación.`} />
            )}
          </>
        ) : (
          <TarjetaActor actor="Próximo control" texto={`${primerNombre} pide hora en ${redSalud.posta.nombre}, como indica el mensaje.`} />
        )}
      </div>
    </Pantalla>
  )
}
