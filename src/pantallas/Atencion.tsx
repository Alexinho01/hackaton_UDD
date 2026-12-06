import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Circle, CircleAlert, CircleCheck, Mic, Pencil } from 'lucide-react'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import BannerPrioridad from '../componentes/BannerPrioridad'
import Boton from '../componentes/Boton'
import FilaAlerta, { ListaSugerencias } from '../componentes/FilaAlerta'
import { Filas, Tarjeta } from '../componentes/Grupo'
import Pantalla from '../componentes/Pantalla'
import PasosFlujo from '../componentes/PasosFlujo'
import { campo } from '../componentes/estilos'
import { useDictado } from '../estado/useDictado'
import { useEstado } from '../estado/contexto'
import { useVolver } from '../estado/useVolver'
import { pedirFicha } from '../servicios/ficha'
import { normalizar, sugerir } from '../../api/_lib/ficha-local'
import { combinarAlertas, evaluarReglas } from '../../api/_lib/reglas'
import { theme } from '../theme'
import type { Ficha, Paciente, SignosVitales } from '../types'

type Paso = 'dictar' | 'cargando' | 'revisar' | 'indicaciones' | 'error'

const SIGNOS: { clave: keyof SignosVitales; etiqueta: string }[] = [
  { clave: 'paSistolica', etiqueta: 'PA sistólica (mmHg)' },
  { clave: 'paDiastolica', etiqueta: 'PA diastólica (mmHg)' },
  { clave: 'fc', etiqueta: 'Frecuencia cardíaca (lpm)' },
  { clave: 'fr', etiqueta: 'Frecuencia respiratoria (rpm)' },
  { clave: 'temperatura', etiqueta: 'Temperatura (°C)' },
  { clave: 'satO2', etiqueta: 'Saturación O2 (%)' },
  { clave: 'glicemia', etiqueta: 'Glicemia (mg/dL)' },
]

const columna: CSSProperties = { display: 'flex', flexDirection: 'column', gap: theme.space.md }

const etiqueta: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space.sm,
  minWidth: 0,
  padding: 0,
  ...theme.font.etiqueta,
  color: theme.colors.textoSuave,
}

const etiquetaSigno: CSSProperties = etiqueta

const filaTexto: CSSProperties = { margin: 0, padding: `${theme.space.fila} ${theme.space.md}`, fontSize: theme.font.size.subhead }

const lineas = (texto: string) => texto.split('\n').map((l) => l.trim()).filter(Boolean)

function Cabecera({ paciente }: { paciente: Paciente }) {
  const { antecedentes, alergias } = paciente
  return (
    <Tarjeta>
      <Filas>
        <p style={{ ...filaTexto, color: theme.colors.textoSuave }}>Antecedentes: {antecedentes.length ? antecedentes.join(', ') : 'sin registro'}</p>
        <p
          style={{
            ...filaTexto,
            color: alergias.length ? theme.tonos.rojo.texto : theme.colors.textoSuave,
            fontWeight: alergias.length ? theme.font.weight.semibold : theme.font.weight.normal,
          }}
        >
          Alergias: {alergias.length ? alergias.join(', ') : 'ninguna conocida'}
        </p>
      </Filas>
    </Tarjeta>
  )
}

const enlace: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.space.xs,
  minHeight: theme.touchMin,
  padding: `0 ${theme.space.sm}`,
  border: 0,
  background: 'none',
  color: theme.colors.primario,
  fontFamily: 'inherit',
  fontSize: theme.font.size.callout,
  fontWeight: theme.font.weight.semibold,
  cursor: 'pointer',
}

const numero = (n: number) => String(n).replace('.', ',')

// El color de cada signo sale de las mismas reglas de la ficha, evaluadas con ese signo solo.
function tonoSigno(signos: SignosVitales, paciente: Paciente) {
  const alertas = evaluarReglas(signos, paciente)
  if (alertas.some((a) => a.severidad === 'roja')) return theme.tonos.rojo
  if (alertas.length) return theme.tonos.naranja
  return null
}

function ResumenFicha({ paciente, motivo, sintomas, signos, medicamentos, onCorregir }: {
  paciente: Paciente
  motivo: string
  sintomas: string[]
  signos: SignosVitales
  medicamentos: string[]
  onCorregir: () => void
}) {
  const { paSistolica: sis, paDiastolica: dia } = signos
  // Se compara por el nombre del fármaco: la IA puede reescribir la dosis de un remedio que ya estaba en el registro.
  const farmaco = (m: string) => m.trim().split(/\s+/)[0].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const registrados = new Set(paciente.medicamentos.map(farmaco))
  const deRegistro = medicamentos.filter((m) => registrados.has(farmaco(m)))
  const deHoy = medicamentos.filter((m) => !registrados.has(farmaco(m)))
  const chips: { nombre: string; valor: string; unidad: string; solo: SignosVitales }[] = [
    ...(sis || dia ? [{ nombre: 'Presión', valor: `${sis ?? '?'}/${dia ?? '?'}`, unidad: 'mmHg', solo: { paSistolica: sis, paDiastolica: dia } }] : []),
    ...(signos.fc ? [{ nombre: 'Pulso', valor: String(signos.fc), unidad: 'lpm', solo: { fc: signos.fc } }] : []),
    ...(signos.satO2 ? [{ nombre: 'Saturación', valor: String(signos.satO2), unidad: '%', solo: { satO2: signos.satO2 } }] : []),
    ...(signos.temperatura ? [{ nombre: 'Temperatura', valor: numero(signos.temperatura), unidad: '°C', solo: { temperatura: signos.temperatura } }] : []),
    ...(signos.glicemia ? [{ nombre: 'Glicemia', valor: String(signos.glicemia), unidad: 'mg/dL', solo: { glicemia: signos.glicemia } }] : []),
    ...(signos.fr ? [{ nombre: 'Respiración', valor: String(signos.fr), unidad: 'rpm', solo: { fr: signos.fr } }] : []),
  ]
  return (
    <section aria-labelledby="titulo-entendido">
      <Tarjeta>
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.md, padding: theme.space.md }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.sm }}>
            <h2 id="titulo-entendido" style={{ ...etiqueta, margin: 0, fontWeight: theme.font.weight.normal }}>Lo que entendió el asistente</h2>
            <button type="button" className="pulsable" onClick={onCorregir} style={{ ...enlace, marginRight: `-${theme.space.sm}` }}>
              <Pencil size={theme.icono.sm} aria-hidden="true" />
              Corregir
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.sm }}>
            <strong style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>{motivo || 'Sin motivo de consulta'}</strong>
            {sintomas.length > 0 && (
              <ul aria-label="Síntomas" style={{ display: 'flex', flexWrap: 'wrap', gap: theme.space.xs, margin: 0, padding: 0, listStyle: 'none' }}>
                {sintomas.map((s) => (
                  <li key={s} style={{ padding: `${theme.space.xs} ${theme.space.sm}`, borderRadius: theme.radius.sm, background: theme.colors.superficieSuave, fontSize: theme.font.size.subhead }}>{s}</li>
                ))}
              </ul>
            )}
          </div>
          {chips.length === 0 ? (
            <p style={{ margin: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>No se dictaron signos vitales.</p>
          ) : (
            <ul aria-label="Signos vitales" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: theme.space.sm, margin: 0, padding: 0, listStyle: 'none' }}>
              {chips.map(({ nombre, valor, unidad, solo }) => {
                const tono = tonoSigno(solo, paciente)
                return (
                  <li
                    key={nombre}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0,
                      minWidth: 0,
                      padding: theme.space.sm,
                      borderRadius: theme.radius.sm,
                      border: `${theme.hairline} solid ${tono?.texto ?? theme.colors.separador}`,
                      color: tono?.texto ?? theme.colors.texto,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.xs, ...theme.font.etiqueta, color: tono?.texto ?? theme.colors.textoSuave }}>
                      {nombre}
                      {tono && <CircleAlert size={theme.icono.sm} role="img" aria-label="fuera de rango" style={{ flexShrink: 0 }} />}
                    </span>
                    <span style={{ fontSize: theme.font.size.title3, fontWeight: theme.font.weight.medium, lineHeight: theme.font.lineHeightTitulo, whiteSpace: 'nowrap' }}>{valor}</span>
                    <span style={{ fontSize: theme.font.size.caption, color: theme.colors.textoSuave }}>{unidad}</span>
                  </li>
                )
              })}
            </ul>
          )}
          {deRegistro.length > 0 && (
            <p style={{ margin: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>Medicamentos de su registro: {deRegistro.join(' · ')}</p>
          )}
          {deHoy.length > 0 && (
            <p style={{ margin: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>Mencionado hoy: {deHoy.join(' · ')}</p>
          )}
        </div>
      </Tarjeta>
    </section>
  )
}

import { PREFIJO_BORRADOR } from '../estado/borrador'

interface Borrador {
  texto: string
  ficha?: Ficha
  motivo: string
  sintomas: string
  signos: SignosVitales
  medicamentos: string
  indicaciones: string
}

function leerBorrador(clave: string): Borrador | null {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? 'null') as Borrador | null
  } catch {
    return null
  }
}

// Guía de qué dictar; cada punto se marca cuando el texto ya lo menciona.
const GUIA: { texto: string; ejemplo: string; re: RegExp }[] = [
  { texto: 'Motivo y desde cuándo', ejemplo: '«consulta por tos desde hace dos días»', re: /\b(viene|consulta|control|dolor|fiebre|mareo|tos|v[oó]mito|desde|hace \w+ (d[ií]as?|horas?|semanas?))/i },
  { texto: 'Signos vitales', ejemplo: '«presión 120 con 80, pulso 76, temperatura 36,8»', re: /\b(presi[oó]n|pulso|satur|temperatura|glicemia|hemoglucotest|hgt)/i },
  { texto: 'Medicamentos que toma', ejemplo: '«toma losartán en la mañana»', re: /\b(toma|tomando|medicamento|le dio|sigue con|usa)\b/i },
  { texto: 'Lo que no tiene (opcional)', ejemplo: '«no tiene fiebre»', re: /\b(no tiene|niega|no presenta|sin dolor|sin fiebre)/i },
]

function GuiaDictado({ texto }: { texto: string }) {
  return (
    <section aria-labelledby="titulo-guia">
      <Tarjeta>
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.fila, padding: theme.space.md }}>
          <h2 id="titulo-guia" style={{ ...etiqueta, margin: 0 }}>Qué decir</h2>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: theme.space.fila, margin: 0, padding: 0, listStyle: 'none' }}>
            {GUIA.map(({ texto: punto, ejemplo, re }) => {
              const listo = re.test(texto)
              return (
                <li key={punto} style={{ display: 'flex', gap: theme.space.fila, alignItems: 'flex-start' }}>
                  {listo ? (
                    <CircleCheck size={theme.icono.lg} role="img" aria-label="ya dictado" style={{ flexShrink: 0, color: theme.tonos.verde.texto }} />
                  ) : (
                    <Circle size={theme.icono.lg} role="img" aria-label="falta" style={{ flexShrink: 0, color: theme.colors.bordeCampo }} />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: theme.font.weight.semibold, color: listo ? theme.tonos.verde.texto : theme.colors.texto }}>{punto}</p>
                    <p style={{ margin: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>{ejemplo}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </Tarjeta>
    </section>
  )
}

// Safari en iOS falla seguido con el dictado continuo, sobre todo después de reproducir audio.
// El iPad nuevo se presenta como Mac, por eso el chequeo de pantalla táctil.
const ES_IOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

// Barras animadas con CSS; con movimiento reducido queda un punto rojo fijo (estilos.css).
function Onda() {
  return (
    <span className="onda" aria-hidden="true">
      <span /><span /><span /><span />
    </span>
  )
}

function AtencionPaciente({ paciente }: { paciente: Paciente }) {
  const navigate = useNavigate()
  const volver = useVolver('/pacientes')
  const location = useLocation()
  const [params] = useSearchParams()
  const { obtenerFicha, guardarFicha } = useEstado()
  const existente = obtenerFicha(paciente.id)

  // cargando y error no van en la URL: no son un lugar al que se pueda volver.
  const [transitorio, setTransitorio] = useState<'cargando' | 'error' | null>(null)
  const montada = useRef(true)
  const enCurso = useRef(false)
  const guardando = useRef(false)
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])
  // La ficha solo se guarda al decidir; el borrador evita perder lo dictado y corregido si el
  // profesional sale antes (flecha, otra app, recarga).
  const claveBorrador = `${PREFIJO_BORRADOR}${paciente.id}`
  const [borrador] = useState(() => leerBorrador(claveBorrador))
  const [texto, setTexto] = useState(borrador?.texto ?? existente?.transcripcion ?? '')
  const [corrigiendo, setCorrigiendo] = useState(false)
  const [ficha, setFicha] = useState<Ficha | undefined>(borrador?.ficha ?? existente)
  const [esEjemplo, setEsEjemplo] = useState(false)
  const [detalleError, setDetalleError] = useState('')
  const [motivo, setMotivo] = useState(borrador?.motivo ?? existente?.motivoConsulta ?? '')
  const [sintomas, setSintomas] = useState(borrador?.sintomas ?? existente?.sintomas.join('\n') ?? '')
  const [signos, setSignos] = useState<SignosVitales>(borrador?.signos ?? existente?.signos ?? {})
  const [medicamentos, setMedicamentos] = useState(borrador?.medicamentos ?? existente?.medicamentosActuales.join('\n') ?? '')
  const [indicaciones, setIndicaciones] = useState(borrador?.indicaciones ?? existente?.indicacionesPaciente ?? '')

  useEffect(() => {
    if (guardando.current) return
    const vacio = !texto.trim() && !ficha
    try {
      if (vacio) localStorage.removeItem(claveBorrador)
      else localStorage.setItem(claveBorrador, JSON.stringify({ texto, ficha, motivo, sintomas, signos, medicamentos, indicaciones } satisfies Borrador))
    } catch {
      // Sin espacio o en modo privado: se sigue trabajando, solo que sin borrador.
    }
  }, [claveBorrador, texto, ficha, motivo, sintomas, signos, medicamentos, indicaciones])

  const dictado = useDictado((t) => setTexto((previo) => (previo ? `${previo} ${t}` : t)))

  async function armarFicha(dictada: string) {
    if (enCurso.current) return
    enCurso.current = true
    dictado.detener()
    setTransitorio('cargando')
    try {
      const resultado = await pedirFicha(paciente, dictada)
      setFicha(resultado.ficha)
      setEsEjemplo(resultado.esEjemplo)
      setMotivo(resultado.ficha.motivoConsulta)
      setSintomas(resultado.ficha.sintomas.join('\n'))
      setSignos(resultado.ficha.signos)
      setMedicamentos(resultado.ficha.medicamentosActuales.join('\n'))
      setIndicaciones(resultado.ficha.indicacionesPaciente)
      setCorrigiendo(false)
      // Si salió de la pantalla mientras cargaba, navegar acá lo arrastraría de vuelta.
      if (!montada.current) return
      setTransitorio(null)
      ir('revisar')
    } catch (e) {
      if (!montada.current) return
      setDetalleError(e instanceof Error ? e.message : 'Error desconocido')
      setTransitorio('error')
    } finally {
      enCurso.current = false
    }
  }

  // Lo corregido por el profesional vuelve a pasar por las reglas; las alertas de IA se conservan.
  // El texto editado se suma a lo dictado: borrar un síntoma de la ficha no apaga una alarma que sí se dijo.
  const { vista, signosCambiaron } = useMemo(() => {
    if (!ficha) return { vista: undefined, signosCambiaron: false }
    const textoCambio = motivo.trim() !== ficha.motivoConsulta || lineas(sintomas).join('\n') !== ficha.sintomas.join('\n')
    const texto = textoCambio ? `${ficha.transcripcion}. ${motivo}. ${lineas(sintomas).join('. ')}` : ficha.transcripcion
    const reglas = evaluarReglas(signos, paciente, normalizar(texto.toLowerCase()))
    const alertas = combinarAlertas(reglas, ficha.alertas.filter((a) => a.fuente === 'ia'))
    const cambiaron = textoCambio || JSON.stringify(signos) !== JSON.stringify(ficha.signos)
    // Solo reglas: las alertas de IA citan los signos dictados y ensuciarían la justificación.
    const sugerencia = cambiaron ? sugerir(reglas, paciente) : ficha.sugerencia
    return {
      vista: { ...ficha, alertas, sugerencia },
      signosCambiaron: cambiaron,
    }
  }, [ficha, signos, paciente, motivo, sintomas])

  // El paso vive en la URL para que el atrás nativo retroceda de paso; sin ficha no hay nada que revisar.
  const pedido = params.get('paso')
  const pasoUrl = pedido === 'dictar' || pedido === 'revisar' || pedido === 'indicaciones' ? pedido : existente || borrador?.ficha ? 'revisar' : 'dictar'
  const paso: Paso = transitorio ?? (pasoUrl !== 'dictar' && !vista ? 'dictar' : pasoUrl)
  const desde = (location.state as { desde?: Paso } | null)?.desde

  function ir(destino: 'revisar' | 'indicaciones') {
    navigate(`?paso=${destino}`, { state: { desde: pasoUrl } })
  }
  // Si el paso anterior ya está en el historial se retrocede a él; si no, se reemplaza para no duplicarlo.
  function atrasA(destino: 'dictar' | 'revisar') {
    if (desde === destino) navigate(-1)
    else navigate(`?paso=${destino}`, { replace: true })
  }
  const flecha = () => (paso === 'indicaciones' ? atrasA('revisar') : paso === 'revisar' && desde === 'dictar' ? navigate(-1) : volver())

  const senales = vista?.alertas.filter((a) => a.fuente === 'regla') ?? []
  const sugerenciasIA = vista?.alertas.filter((a) => a.fuente === 'ia') ?? []

  // La vista del paciente distingue lo aprobado de lo que no por este campo: con texto, el
  // profesional ya aprobó las indicaciones; vacío, el mensaje que manda es el de la derivación.
  function guardar(destino: string, indicacionesFinales: string) {
    if (!vista || guardando.current) return
    guardando.current = true
    guardarFicha({
      ...vista,
      motivoConsulta: motivo.trim(),
      sintomas: lineas(sintomas),
      signos,
      medicamentosActuales: lineas(medicamentos),
      indicacionesPaciente: indicacionesFinales,
      paciente,
    })
    localStorage.removeItem(claveBorrador)
    navigate(destino, { replace: true })
  }

  const vacio = !texto.trim() && !dictado.escuchando
  let pie: ReactNode = null
  if (paso === 'dictar') {
    pie = (
      <Boton variante="primario" ancho="completo" disabled={texto.trim().length < 10} onClick={() => armarFicha(texto)}>
        Armar ficha
      </Boton>
    )
  } else if (paso === 'error') {
    pie = <Boton variante="primario" ancho="completo" onClick={() => armarFicha(texto)}>Reintentar</Boton>
  } else if (paso === 'indicaciones') {
    pie = (
      <Boton variante="primario" ancho="completo" disabled={!indicaciones.trim()} onClick={() => guardar(`/listo/${paciente.id}`, indicaciones.trim())}>
        Aprobar y enviar
      </Boton>
    )
  }

  return (
    // Instalada en el celular no hay botón atrás del navegador: sin esta flecha no se sale de la atención.
    <Pantalla
      titulo={paciente.nombre}
      subtitulo={`${paciente.edad} años · ${paciente.localidad}`}
      atras={{ onClick: flecha, etiqueta: 'Volver' }}
      rol="Vista del profesional"
      pie={pie}
    >
      <PasosFlujo
        paso={paso === 'revisar' ? 2 : paso === 'indicaciones' ? 3 : 1}
        conDerivacion={paso === 'indicaciones' ? false : paso === 'revisar' ? !!vista?.sugerencia.derivar : true}
      />
      <div style={{ ...columna, gap: theme.space.lg }}>
        <Cabecera paciente={paciente} />

        {paso === 'dictar' && (
          <div style={columna}>
            <GuiaDictado texto={`${texto} ${dictado.parcial}`} />
            {ES_IOS && (
              <p style={{ margin: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>
                En iPhone, toca el cuadro de texto y dicta con el micrófono del teclado. Funciona mejor que el botón Dictar.
              </p>
            )}
            {dictado.soportado ? (
              <button
                type="button"
                className="pulsable"
                aria-pressed={dictado.escuchando}
                onClick={dictado.escuchando ? dictado.detener : dictado.iniciar}
                style={{
                  width: '100%',
                  minHeight: theme.touchGrande,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: theme.space.sm,
                  padding: `${theme.space.sm} ${theme.space.md}`,
                  fontFamily: 'inherit',
                  fontSize: theme.font.size.title3,
                  fontWeight: theme.font.weight.semibold,
                  lineHeight: theme.font.lineHeight,
                  textAlign: 'center',
                  cursor: 'pointer',
                  border: dictado.escuchando ? `${theme.hairline} solid ${theme.colors.primario}` : vacio ? 0 : `${theme.hairline} solid ${theme.colors.bordeCampo}`,
                  borderRadius: theme.radius.boton,
                  color: dictado.escuchando ? theme.colors.primario : vacio ? theme.colors.primarioTexto : theme.colors.texto,
                  background: dictado.escuchando ? theme.colors.primarioSuave : vacio ? theme.colors.primario : 'transparent',
                }}
              >
                {dictado.escuchando ? <Onda /> : <Mic size={theme.icono.xl} aria-hidden="true" />}
                {dictado.escuchando ? 'Detener dictado' : vacio ? 'Dictar la atención' : 'Seguir dictando'}
              </button>
            ) : (
              <Aviso tono="gris">Este navegador no permite dictar. Escribe la atención a mano.</Aviso>
            )}

            <p aria-live="polite" style={{ margin: 0, minHeight: theme.space.lg, fontSize: theme.font.size.title3, color: theme.colors.texto, fontStyle: 'italic' }}>
              {dictado.parcial}
            </p>

            <label style={etiqueta}>
              Lo que se escuchó (puedes corregirlo o escribir)
              <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} style={{ ...campo, resize: 'vertical' }} />
            </label>
            <p aria-live="polite" className="sr-only">{dictado.escuchando ? 'Escuchando' : ''}</p>
            {dictado.error && <Aviso tono="rojo" role="alert">{dictado.error}</Aviso>}
          </div>
        )}

        {paso === 'cargando' && (
          <PanelEstado role="status" aria-busy="true" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: theme.space.sm, minHeight: theme.alto.esqueletoFicha }}>
            <p style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold }}>Armando la ficha…</p>
            <p style={{ margin: 0, fontWeight: theme.font.weight.normal, color: theme.colors.textoSuave }}>La IA ordena lo que dictaste; tú revisas y decides.</p>
          </PanelEstado>
        )}

        {paso === 'error' && (
          <div style={columna}>
            <Aviso tono="rojo" role="alert">
              <strong>No pudimos armar la ficha</strong>
              <p style={{ margin: 0 }}>{detalleError}</p>
            </Aviso>
            <Boton variante="secundario" ancho="completo" onClick={() => setTransitorio(null)}>Volver a dictar</Boton>
          </div>
        )}

        {paso === 'revisar' && vista && (
          <div style={columna}>
            {esEjemplo && <Aviso tono="naranja" role="status">No pudimos conectar con el servidor. Esta es una ficha de ejemplo: revísala con más cuidado.</Aviso>}

            <section aria-label="Sugerencia del asistente">
              {vista.sugerencia.derivar ? (
                <BannerPrioridad prioridad={vista.sugerencia.prioridad}>
                  <strong style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>{vista.sugerencia.especialidad}</strong>
                  {senales.length === 0 && (
                    <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.texto }}>{vista.sugerencia.justificacion}</span>
                  )}
                </BannerPrioridad>
              ) : (
                <Tarjeta>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs, padding: theme.space.md }}>
                    <strong style={{ fontWeight: theme.font.weight.semibold }}>La IA no sugiere derivar</strong>
                    <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>{vista.sugerencia.justificacion}</span>
                  </div>
                </Tarjeta>
              )}
            </section>

            <div aria-live="polite" style={columna}>
              <section aria-labelledby="titulo-senales" style={columna}>
                <h2 id="titulo-senales" style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold }}>Señales de alarma</h2>
                <Tarjeta>
                  {senales.length === 0 && vista.sugerencia.derivar ? (
                    // Las señales salen de umbrales fijos; la IA puede ver un riesgo que esas reglas no cubren.
                    // Un "sin alarma" en verde junto a una prioridad alta se lee como contradicción.
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: theme.space.fila, padding: theme.space.md, color: theme.colors.texto }}>
                      <CircleAlert size={theme.icono.lg} aria-hidden="true" style={{ flexShrink: 0, color: theme.tonos.gris.texto }} />
                      <span style={{ display: 'flex', flexDirection: 'column', gap: theme.space.xs }}>
                        <strong style={{ fontWeight: theme.font.weight.semibold }}>Ninguna regla fija se activó</strong>
                        <span style={{ fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>
                          La IA igual sugiere prioridad {vista.sugerencia.prioridad} por lo dictado. Revisa su justificación arriba.
                        </span>
                      </span>
                    </div>
                  ) : senales.length === 0 ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: theme.space.fila, padding: theme.space.md, color: theme.colors.texto, fontWeight: theme.font.weight.semibold }}>
                      <CircleCheck size={theme.icono.lg} aria-hidden="true" style={{ flexShrink: 0 }} />
                      Sin señales de alarma
                    </div>
                  ) : (
                    <Filas>
                      {senales.map((alerta, i) => (
                        <FilaAlerta key={`${alerta.senal}-${i}`} alerta={alerta} indice={i} />
                      ))}
                    </Filas>
                  )}
                </Tarjeta>
              </section>
            </div>

            {corrigiendo ? (
            <section aria-labelledby="titulo-datos" style={columna}>
              <div>
                <h2 id="titulo-datos" style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold }}>Datos de la ficha</h2>
                <p style={{ margin: `${theme.space.xs} 0 0`, fontSize: theme.font.size.callout, color: theme.colors.textoSuave }}>Corrige lo que el dictado haya entendido mal. Las alarmas se recalculan solas.</p>
              </div>
            <label style={etiqueta}>
              Motivo de consulta
              <input value={motivo} onChange={(e) => setMotivo(e.target.value)} style={campo} />
            </label>
            <label style={etiqueta}>
              Síntomas (uno por línea)
              <textarea value={sintomas} onChange={(e) => setSintomas(e.target.value)} rows={4} style={{ ...campo, resize: 'vertical' }} />
            </label>

            <fieldset style={{ margin: 0, padding: 0, border: 'none', minWidth: 0 }}>
              <legend style={{ ...etiqueta, marginBottom: theme.space.sm }}>Signos vitales</legend>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: theme.space.md }}>
                {SIGNOS.map(({ clave, etiqueta: nombre }) => (
                  <label key={clave} style={etiquetaSigno}>
                    {nombre}
                    <input
                      type="number"
                      inputMode="decimal"
                      value={signos[clave] ?? ''}
                      onChange={(e) => setSignos({ ...signos, [clave]: e.target.value === '' ? undefined : Number(e.target.value) })}
                      style={campo}
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            <label style={etiqueta}>
              Medicamentos actuales (uno por línea)
              <textarea value={medicamentos} onChange={(e) => setMedicamentos(e.target.value)} rows={4} style={{ ...campo, resize: 'vertical' }} />
            </label>
            <Boton variante="secundario" ancho="completo" onClick={() => setCorrigiendo(false)}>Listo, ver resumen</Boton>
            </section>
            ) : (
              <ResumenFicha
                paciente={paciente}
                motivo={motivo.trim()}
                sintomas={lineas(sintomas)}
                signos={signos}
                medicamentos={lineas(medicamentos)}
                onCorregir={() => setCorrigiendo(true)}
              />
            )}

            {sugerenciasIA.length > 0 && (
                <section aria-label="Sugerencias de la IA para el médico" style={columna}>
                  <strong style={{ fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>Sugerencias de la IA para el médico</strong>
                  <ListaSugerencias
                    alertas={sugerenciasIA}
                    aviso={
                      signosCambiaron && (
                        <p style={{ margin: 0, fontSize: theme.font.size.footnote, color: theme.colors.textoSuave }}>
                          La IA hizo estas sugerencias con los datos dictados, antes de tu corrección.
                        </p>
                      )
                    }
                  />
                </section>
              )}

            {/* Sin pie fijo: un botón siempre a la vista empuja a seguir la sugerencia antes de revisar. */}
            <section aria-labelledby="titulo-decision" style={{ ...columna, gap: theme.space.sm }}>
              <h2 id="titulo-decision" style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold }}>Tu decisión</h2>
              <p style={{ margin: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }}>El asistente sugiere; decides tú después de revisar la ficha.</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: theme.space.sm }}>
                <Boton variante="secundario" ancho="completo" onClick={() => ir('indicaciones')}>No derivar</Boton>
                <Boton variante="primario" ancho="completo" onClick={() => guardar(`/derivacion/${paciente.id}`, '')}>Derivar</Boton>
              </div>
            </section>


            {/* Sin esto, un paciente con ficha guardada nunca vuelve a mostrar el dictado. */}
            <button type="button" className="pulsable" onClick={() => atrasA('dictar')} style={{ ...enlace, alignSelf: 'center', fontWeight: theme.font.weight.normal }}>
              <Mic size={theme.icono.sm} aria-hidden="true" />
              Dictar de nuevo
            </button>
          </div>
        )}

        {paso === 'indicaciones' && (
          <div style={columna}>
            <h2 style={{ margin: 0, fontSize: theme.font.size.title3, fontWeight: theme.font.weight.semibold }}>Indicaciones para {paciente.nombre.split(' ')[0]}</h2>
            <p style={{ margin: 0, color: theme.colors.textoSuave, fontSize: theme.font.size.subhead }}>
              Sin derivación, esto es lo único que le llega. Corrígelo si hace falta y apruébalo tú.
            </p>
            <textarea
              aria-label="Texto de las indicaciones al paciente"
              value={indicaciones}
              onChange={(e) => setIndicaciones(e.target.value)}
              rows={10}
              placeholder={`Qué hace ${paciente.nombre.split(' ')[0]} con sus medicamentos, cuándo vuelve a control y con qué señales vuelve antes.`}
              style={{ ...campo, resize: 'vertical' }}
            />
            <Boton variante="secundario" ancho="completo" onClick={() => atrasA('revisar')}>Volver a la ficha</Boton>
          </div>
        )}
      </div>
    </Pantalla>
  )
}

export default function Atencion() {
  const { pacienteId } = useParams()
  const navigate = useNavigate()
  const { obtenerPaciente, cargando } = useEstado()
  const paciente = pacienteId ? obtenerPaciente(pacienteId) : undefined

  if (!paciente) {
    return (
      <Pantalla pie={<Boton variante="primario" ancho="completo" onClick={() => navigate('/', { replace: true })}>Volver al inicio</Boton>}>
        <Aviso tono="rojo" role="alert" style={{ textAlign: 'center', fontWeight: theme.font.weight.semibold }}>No encontramos a este paciente</Aviso>
      </Pantalla>
    )
  }
  // Los estados iniciales de AtencionPaciente se fijan una sola vez: si monta antes de que
  // llegue la ficha guardada, la atención ya hecha queda como si nunca se hubiera dictado.
  if (cargando) {
    return (
      <Pantalla>
        <PanelEstado role="status" aria-busy="true" style={{ minHeight: theme.alto.esqueletoFicha }}>Cargando la atención…</PanelEstado>
      </Pantalla>
    )
  }
  return <AtencionPaciente key={paciente.id} paciente={paciente} />
}
