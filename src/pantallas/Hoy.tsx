import { useEffect, useState, type ReactNode } from 'react'
import { ChevronRight, CircleHelp, Hospital, MapPin, Mic, Search, UserPlus, Users, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import Boton from '../componentes/Boton'
import { Filas, Tarjeta } from '../componentes/Grupo'
import Insignia from '../componentes/Insignia'
import Pantalla from '../componentes/Pantalla'
import { useEstado } from '../estado/contexto'
import { estadoDe } from '../estado/resumen'
import redSalud from '../../data/red-salud.json'
import { theme } from '../theme'

const ZONA = 'America/Santiago'

const saludoDe = (ahora: Date) => {
  const hora = Number(ahora.toLocaleTimeString('es-CL', { hour: '2-digit', hour12: false, timeZone: ZONA }))
  return hora >= 6 && hora < 12 ? 'Buenos días' : hora >= 12 && hora < 20 ? 'Buenas tardes' : 'Buenas noches'
}

const cuando = (ahora: Date) =>
  `${ahora
    .toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONA })
    .replace(',', '')
    .replace(/^./, (c) => c.toUpperCase())} · ${ahora.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA })}`

function Fila({ Icono, texto, onClick }: { Icono: LucideIcon; texto: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="pulsable"
      onClick={onClick}
      style={{
        width: '100%',
        minHeight: theme.touchMin,
        display: 'flex',
        alignItems: 'center',
        gap: theme.space.fila,
        padding: `${theme.space.fila} ${theme.space.md}`,
        textAlign: 'left',
        fontFamily: 'inherit',
        fontSize: theme.font.size.body,
        color: theme.colors.texto,
        background: 'none',
        border: 0,
        cursor: 'pointer',
      }}
    >
      <Icono size={theme.icono.lg} aria-hidden="true" color={theme.colors.primario} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{texto}</span>
      <ChevronRight size={theme.icono.md} aria-hidden="true" color={theme.colors.bordeCampo} style={{ flexShrink: 0 }} />
    </button>
  )
}

function Lista({ children }: { children: ReactNode }) {
  return (
    <Tarjeta>
      <Filas>{children}</Filas>
    </Tarjeta>
  )
}

function Cifra({ valor, etiqueta, tono }: { valor: number; etiqueta: string; tono?: 'rojo' }) {
  return (
    <p style={{ flex: 1, margin: 0, padding: theme.space.md, display: 'flex', flexDirection: 'column', gap: theme.space.xs }}>
      <span style={{ fontSize: theme.font.size.largeTitle, fontWeight: theme.font.weight.medium, lineHeight: theme.font.lineHeightTitulo, color: tono ? theme.tonos[tono].texto : theme.colors.texto }}>{valor}</span>
      <span style={{ ...theme.font.etiqueta, color: theme.colors.textoSuave }}>{etiqueta}</span>
    </p>
  )
}

export default function Hoy() {
  const navigate = useNavigate()
  const { pacientes, fichas, derivaciones, cargando, error } = useEstado()
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])

  const porAtender = pacientes.filter((p) => estadoDe(p.id, fichas, derivaciones) === 'sin_atender')
  const siguiente = porAtender[0]
  const esperando = Object.keys(derivaciones).length
  const hayAlta = Object.values(derivaciones).some((d) => d.ficha?.sugerencia?.prioridad === 'alta')

  return (
    <Pantalla>
      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
        <header>
          <p style={{ margin: `${theme.space.sm} 0 ${theme.space.xs}`, fontSize: theme.font.size.footnote, fontWeight: theme.font.weight.semibold, color: theme.colors.textoSuave }}>DocFlow</p>
          <h1 style={{ margin: 0, fontSize: theme.font.size.largeTitle, fontWeight: theme.font.weight.semibold, letterSpacing: theme.font.trackingTitulo, lineHeight: theme.font.lineHeightTitulo }}>
            {saludoDe(ahora)}
          </h1>
          <p style={{ margin: `${theme.space.xs} 0 ${theme.space.sm}`, fontSize: theme.font.size.body, color: theme.colors.textoSuave }}>{cuando(ahora)}</p>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: theme.space.xs }}>
            <MapPin size={theme.icono.sm} aria-hidden="true" color={theme.tonos.azul.texto} />
            <Insignia tono="azul">{redSalud.posta.nombre}</Insignia>
          </span>
        </header>

        {cargando ? (
          <PanelEstado role="status" aria-busy="true" style={{ minHeight: theme.alto.esqueletoLista }}>Cargando el día…</PanelEstado>
        ) : (
          <>
            {error && (
              <Aviso tono="naranja" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
                <p style={{ margin: 0 }}>{error}</p>
                <Boton variante="secundario" ancho="completo" onClick={() => window.location.reload()}>Reintentar</Boton>
              </Aviso>
            )}

            <>
                <Tarjeta>
                  <div style={{ display: 'flex' }}>
                    <Cifra valor={porAtender.length} etiqueta="por atender" />
                    <Cifra valor={esperando} etiqueta={esperando === 1 ? 'derivación enviada' : 'derivaciones enviadas'} tono={hayAlta ? 'rojo' : undefined} />
                  </div>
                </Tarjeta>

                {siguiente ? (
                  <Tarjeta>
                    <section aria-labelledby="titulo-siguiente" style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md, padding: theme.space.md }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs }}>
                        <h2 id="titulo-siguiente" style={{ margin: 0, ...theme.font.etiqueta, color: theme.colors.textoSuave }}>
                          Siguiente paciente
                        </h2>
                        <p style={{ margin: 0, fontSize: theme.font.size.title, fontWeight: theme.font.weight.semibold, letterSpacing: theme.font.trackingTitulo, lineHeight: theme.font.lineHeightTitulo }}>{siguiente.nombre}</p>
                        <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>
                          {siguiente.edad} años · {siguiente.localidad}
                          {siguiente.antecedentes.length > 0 && ` · ${siguiente.antecedentes.join(', ')}`}
                        </span>
                      </div>
                      <Boton variante="primario" ancho="completo" onClick={() => navigate(`/atencion/${siguiente.id}`)}>
                        <Mic size={theme.icono.md} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: theme.space.sm }} />
                        Atender ahora
                      </Boton>
                    </section>
                  </Tarjeta>
                ) : (
                  <PanelEstado style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md }}>
                    <span>No quedan pacientes por atender hoy</span>
                    <Boton variante="primario" ancho="completo" onClick={() => navigate('/pacientes', { state: { buscarRut: true } })}>Inscribir paciente nuevo</Boton>
                  </PanelEstado>
                )}

                <Lista>
                  <Fila Icono={Search} texto="Buscar por RUT" onClick={() => navigate('/pacientes', { state: { buscarRut: true } })} />
                  <Fila Icono={Users} texto="Ver todos los pacientes" onClick={() => navigate('/pacientes')} />
                  {siguiente && <Fila Icono={UserPlus} texto="Inscribir paciente nuevo" onClick={() => navigate('/pacientes', { state: { buscarRut: true } })} />}
                </Lista>
            </>
          </>
        )}

        <Lista>
          <Fila Icono={CircleHelp} texto="¿Cómo funciona?" onClick={() => navigate('/ayuda')} />
          <Fila Icono={Hospital} texto="Vista del hospital" onClick={() => navigate('/bandeja')} />
        </Lista>
      </div>
    </Pantalla>
  )
}
