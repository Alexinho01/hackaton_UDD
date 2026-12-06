import { useMemo, useState, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Mic, MicOff } from 'lucide-react'
import Boton from '../componentes/Boton'
import { useDictado } from '../estado/useDictado'
import { useEstado } from '../estado/contexto'
import { pedirFicha } from '../servicios/ficha'
import { normalizar, sugerir } from '../../api/_lib/ficha-local'
import { combinarAlertas, evaluarReglas } from '../../api/_lib/reglas'
import { theme } from '../theme'
import type { Alerta, Ficha, Paciente, Prioridad, SignosVitales } from '../types'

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

const PRIORIDAD: Record<Prioridad, { fondo: string; color: string }> = {
  alta: { fondo: theme.colors.alertaRojaFondo, color: theme.colors.alertaRoja },
  media: { fondo: theme.colors.alertaAmarillaFondo, color: theme.colors.alertaAmarilla },
  baja: { fondo: theme.colors.okFondo, color: theme.colors.ok },
}

const SEVERIDAD: Record<Alerta['severidad'], { etiqueta: string; fondo: string; color: string }> = {
  roja: { etiqueta: 'Señal roja', fondo: theme.colors.alertaRojaFondo, color: theme.colors.alertaRoja },
  amarilla: { etiqueta: 'Señal amarilla', fondo: theme.colors.alertaAmarillaFondo, color: theme.colors.alertaAmarilla },
}

const columna: CSSProperties = { display: 'flex', flexDirection: 'column', gap: theme.space.md }

const avisoBase: CSSProperties = {
  margin: 0,
  padding: theme.space.md,
  borderRadius: theme.radius.md,
  fontSize: theme.font.size.md,
}
const avisoRojo: CSSProperties = { ...avisoBase, background: theme.colors.alertaRojaFondo, color: theme.colors.alertaRoja, border: `1px solid ${theme.colors.alertaRoja}` }
const avisoAmarillo: CSSProperties = { ...avisoBase, background: theme.colors.alertaAmarillaFondo, color: theme.colors.alertaAmarilla, border: `1px solid ${theme.colors.alertaAmarilla}` }

const panel: CSSProperties = {
  margin: 0,
  padding: theme.space.lg,
  textAlign: 'center',
  background: theme.colors.superficie,
  color: theme.colors.texto,
  border: `1px solid ${theme.colors.borde}`,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadow.card,
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.medium,
}

const etiqueta: CSSProperties = { display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0, fontSize: theme.font.size.md, fontWeight: theme.font.weight.medium }

const campo: CSSProperties = {
  width: '100%',
  maxWidth: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  minHeight: theme.touchMin,
  padding: theme.space.sm,
  fontFamily: 'inherit',
  fontSize: theme.font.size.md,
  fontWeight: theme.font.weight.normal,
  lineHeight: theme.font.lineHeight,
  color: theme.colors.texto,
  background: theme.colors.superficie,
  border: `1px solid ${theme.colors.borde}`,
  borderRadius: theme.radius.md,
}

const tarjeta: CSSProperties = {
  padding: theme.space.md,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadow.card,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space.xs,
}

const insignia: CSSProperties = {
  alignSelf: 'flex-start',
  padding: `${theme.space.xs} ${theme.space.sm}`,
  borderRadius: theme.radius.pill,
  fontSize: theme.font.size.sm,
  fontWeight: theme.font.weight.medium,
}

const volver: CSSProperties = {
  flexShrink: 0,
  width: theme.touchMin,
  minHeight: theme.touchMin,
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
  color: theme.colors.primario,
  background: theme.colors.superficie,
  border: `1px solid ${theme.colors.primario}`,
  borderRadius: theme.radius.md,
}

const lineas = (texto: string) => texto.split('\n').map((l) => l.trim()).filter(Boolean)

function Cabecera({ paciente }: { paciente: Paciente }) {
  const navigate = useNavigate()
  const { antecedentes, alergias } = paciente
  return (
    <header style={{ display: 'flex', alignItems: 'flex-start', gap: theme.space.sm, marginBottom: theme.space.lg }}>
      {/* Instalada en el celular no hay botón atrás del navegador: sin esta flecha no se sale de la atención. */}
      <button type="button" style={volver} onClick={() => navigate('/')} aria-label="Volver a la lista de pacientes">
        <ArrowLeft size={22} aria-hidden="true" />
      </button>
      <div style={{ minWidth: 0 }}>
        <h1 style={{ margin: 0, fontSize: theme.font.size.xl, lineHeight: theme.font.lineHeight }}>{paciente.nombre}</h1>
        <p style={{ margin: 0, fontSize: theme.font.size.md }}>
          {paciente.edad} años · {paciente.localidad}
        </p>
        <p style={{ margin: 0, fontSize: theme.font.size.sm, color: theme.colors.textoSuave }}>
          Antecedentes: {antecedentes.length ? antecedentes.join(', ') : 'sin registro'}
        </p>
        <p
          style={{
            margin: 0,
            fontSize: theme.font.size.sm,
            color: alergias.length ? theme.colors.alertaRoja : theme.colors.textoSuave,
            fontWeight: alergias.length ? theme.font.weight.bold : theme.font.weight.normal,
          }}
        >
          Alergias: {alergias.length ? alergias.join(', ') : 'ninguna conocida'}
        </p>
      </div>
    </header>
  )
}

// Safari en iOS falla seguido con el dictado continuo, sobre todo después de reproducir audio.
// El iPad nuevo se presenta como Mac, por eso el chequeo de pantalla táctil.
const ES_IOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

function AtencionPaciente({ paciente }: { paciente: Paciente }) {
  const navigate = useNavigate()
  const { obtenerFicha, guardarFicha } = useEstado()
  const existente = obtenerFicha(paciente.id)

  const [paso, setPaso] = useState<Paso>(existente ? 'revisar' : 'dictar')
  const [texto, setTexto] = useState(existente?.transcripcion ?? '')
  const [ficha, setFicha] = useState<Ficha | undefined>(existente)
  const [esEjemplo, setEsEjemplo] = useState(false)
  const [detalleError, setDetalleError] = useState('')
  const [motivo, setMotivo] = useState(existente?.motivoConsulta ?? '')
  const [sintomas, setSintomas] = useState(existente?.sintomas.join('\n') ?? '')
  const [signos, setSignos] = useState<SignosVitales>(existente?.signos ?? {})
  const [medicamentos, setMedicamentos] = useState(existente?.medicamentosActuales.join('\n') ?? '')
  const [indicaciones, setIndicaciones] = useState(existente?.indicacionesPaciente ?? '')

  const dictado = useDictado((t) => setTexto((previo) => (previo ? `${previo} ${t}` : t)))

  async function armarFicha(dictada: string) {
    dictado.detener()
    setPaso('cargando')
    try {
      const resultado = await pedirFicha(paciente, dictada)
      setFicha(resultado.ficha)
      setEsEjemplo(resultado.esEjemplo)
      setMotivo(resultado.ficha.motivoConsulta)
      setSintomas(resultado.ficha.sintomas.join('\n'))
      setSignos(resultado.ficha.signos)
      setMedicamentos(resultado.ficha.medicamentosActuales.join('\n'))
      setIndicaciones(resultado.ficha.indicacionesPaciente)
      setPaso('revisar')
    } catch (e) {
      setDetalleError(e instanceof Error ? e.message : 'Error desconocido')
      setPaso('error')
    }
  }

  // Los signos corregidos por el profesional vuelven a pasar por las reglas; las alertas de IA se conservan.
  const { vista, signosCambiaron } = useMemo(() => {
    if (!ficha) return { vista: undefined, signosCambiaron: false }
    const reglas = evaluarReglas(signos, paciente, normalizar(ficha.transcripcion.toLowerCase()))
    const alertas = combinarAlertas(reglas, ficha.alertas.filter((a) => a.fuente === 'ia'))
    const cambiaron = JSON.stringify(signos) !== JSON.stringify(ficha.signos)
    // Solo reglas: las alertas de IA citan los signos dictados y ensuciarían la justificación.
    const sugerencia = cambiaron ? sugerir(reglas, paciente) : ficha.sugerencia
    return {
      vista: { ...ficha, alertas, sugerencia },
      signosCambiaron: cambiaron,
    }
  }, [ficha, signos, paciente])

  // La vista del paciente distingue lo aprobado de lo que no por este campo: con texto, el
  // profesional ya aprobó las indicaciones; vacío, el mensaje que manda es el de la derivación.
  function guardar(destino: string, indicacionesFinales: string) {
    if (!vista) return
    guardarFicha({
      ...vista,
      motivoConsulta: motivo.trim(),
      sintomas: lineas(sintomas),
      signos,
      medicamentosActuales: lineas(medicamentos),
      indicacionesPaciente: indicacionesFinales,
    })
    navigate(destino)
  }

  return (
    <main style={{ maxWidth: theme.anchoMax, margin: '0 auto' }}>
      <Cabecera paciente={paciente} />

      {paso === 'dictar' && (
        <div style={columna}>
          <label style={etiqueta}>
            Atención dictada
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={8}
              style={{ ...campo, resize: 'vertical' }}
            />
          </label>
          {ES_IOS && (
            <p style={{ margin: 0, fontSize: theme.font.size.sm, color: theme.colors.textoSuave }}>
              En iPhone, toca el cuadro de texto y dicta con el micrófono del teclado. Funciona mejor que el botón Dictar.
            </p>
          )}
          <p aria-live="polite" style={{ margin: 0, minHeight: theme.space.lg, color: theme.colors.textoSuave, fontStyle: 'italic' }}>
            {dictado.parcial}
          </p>

          {dictado.soportado ? (
            <button
              type="button"
              aria-pressed={dictado.escuchando}
              onClick={dictado.escuchando ? dictado.detener : dictado.iniciar}
              style={{
                boxSizing: 'border-box',
                width: '100%',
                maxWidth: '100%',
                minHeight: theme.touchGrande,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexWrap: 'wrap',
                gap: theme.space.sm,
                padding: `${theme.space.sm} ${theme.space.md}`,
                fontFamily: 'inherit',
                fontSize: theme.font.size.lg,
                fontWeight: theme.font.weight.bold,
                lineHeight: theme.font.lineHeight,
                textAlign: 'center',
                cursor: 'pointer',
                borderRadius: theme.radius.md,
                color: dictado.escuchando ? theme.colors.alertaRoja : theme.colors.primarioTexto,
                background: dictado.escuchando ? theme.colors.alertaRojaFondo : theme.colors.primario,
                border: `3px solid ${dictado.escuchando ? theme.colors.alertaRoja : theme.colors.primario}`,
              }}
            >
              {dictado.escuchando ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
              {dictado.escuchando ? 'Detener · Escuchando…' : 'Dictar'}
            </button>
          ) : (
            <p style={{ ...avisoBase, background: theme.colors.superficie, color: theme.colors.texto, border: `1px solid ${theme.colors.borde}` }}>
              Este navegador no permite dictar. Escribe la atención a mano.
            </p>
          )}

          {dictado.error && <p role="alert" style={avisoRojo}>{dictado.error}</p>}

          <Boton variante="primario" ancho="completo" disabled={texto.trim().length < 10} onClick={() => armarFicha(texto)}>
            Armar ficha
          </Boton>
        </div>
      )}

      {paso === 'cargando' && (
        <div role="status" aria-busy="true" style={{ ...panel, display: 'flex', flexDirection: 'column', gap: theme.space.sm }}>
          <p style={{ margin: 0, fontSize: theme.font.size.lg, fontWeight: theme.font.weight.bold }}>Armando la ficha…</p>
          <p style={{ margin: 0, color: theme.colors.textoSuave }}>La IA ordena lo que dictaste; tú revisas y decides.</p>
        </div>
      )}

      {paso === 'error' && (
        <div style={columna}>
          <div role="alert" style={avisoRojo}>
            <strong>No pudimos armar la ficha</strong>
            <p style={{ margin: 0 }}>{detalleError}</p>
          </div>
          <Boton variante="primario" ancho="completo" onClick={() => armarFicha(texto)}>Reintentar</Boton>
          <Boton variante="secundario" ancho="completo" onClick={() => setPaso('dictar')}>Volver a dictar</Boton>
        </div>
      )}

      {paso === 'revisar' && vista && (
        <div style={columna}>
          {esEjemplo && <p role="status" style={avisoAmarillo}>No pudimos conectar con el servidor. Esta es una ficha de ejemplo: revísala con más cuidado.</p>}

          <section aria-label="Alertas" aria-live="polite" style={columna}>
            {vista.alertas.length === 0 ? (
              <p style={{ ...avisoBase, background: theme.colors.okFondo, color: theme.colors.ok, border: `1px solid ${theme.colors.ok}`, fontWeight: theme.font.weight.bold }}>
                Sin señales de alarma
              </p>
            ) : (
              vista.alertas.map((alerta) => {
                const sev = SEVERIDAD[alerta.severidad]
                return (
                  <div key={alerta.senal} style={{ ...tarjeta, background: sev.fondo, color: sev.color, border: `1px solid ${sev.color}` }}>
                    <span style={{ fontSize: theme.font.size.sm, fontWeight: theme.font.weight.medium }}>
                      {sev.etiqueta} · {alerta.fuente === 'regla' ? 'Regla' : 'IA'}
                    </span>
                    <strong style={{ fontSize: theme.font.size.md }}>{alerta.senal}</strong>
                    <span style={{ fontSize: theme.font.size.md }}>{alerta.razon}</span>
                  </div>
                )
              })
            )}
            {signosCambiaron && vista.alertas.some((a) => a.fuente === 'ia') && (
              <p style={{ margin: 0, fontSize: theme.font.size.sm, color: theme.colors.textoSuave }}>
                La IA revisó los datos dictados, antes de tu corrección.
              </p>
            )}
          </section>

          <label style={etiqueta}>
            Motivo de consulta
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} style={campo} />
          </label>
          <label style={etiqueta}>
            Síntomas (uno por línea)
            <textarea value={sintomas} onChange={(e) => setSintomas(e.target.value)} rows={4} style={{ ...campo, resize: 'vertical' }} />
          </label>

          <fieldset style={{ margin: 0, padding: 0, border: 'none' }}>
            <legend style={{ padding: 0, marginBottom: theme.space.sm, fontWeight: theme.font.weight.medium }}>Signos vitales</legend>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: theme.space.md }}>
              {SIGNOS.map(({ clave, etiqueta: nombre }) => (
                <label key={clave} style={{ ...etiqueta, fontSize: theme.font.size.sm }}>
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

          <section aria-label="Sugerencia de la IA" style={{ ...tarjeta, background: theme.colors.superficie, border: `1px solid ${theme.colors.borde}` }}>
            {vista.sugerencia.derivar ? (
              <>
                <span style={{ ...insignia, background: PRIORIDAD[vista.sugerencia.prioridad].fondo, color: PRIORIDAD[vista.sugerencia.prioridad].color }}>
                  Prioridad {vista.sugerencia.prioridad}
                </span>
                <strong>{vista.sugerencia.especialidad}</strong>
                <span>{vista.sugerencia.justificacion}</span>
              </>
            ) : (
              <>
                <strong>La IA no sugiere derivar</strong>
                <span style={{ color: theme.colors.textoSuave }}>{vista.sugerencia.justificacion}</span>
              </>
            )}
          </section>

          {/* /derivacion/:id recibe el pacienteId porque Derivación saca la ficha del estado global. */}
          <Boton variante="primario" ancho="completo" onClick={() => guardar(`/derivacion/${paciente.id}`, '')}>Derivar</Boton>
          <Boton variante="secundario" ancho="completo" onClick={() => setPaso('indicaciones')}>Cerrar sin derivar</Boton>
          {/* Sin esto, un paciente con ficha guardada nunca vuelve a mostrar el dictado. */}
          <Boton variante="secundario" ancho="completo" onClick={() => setPaso('dictar')}>Dictar de nuevo</Boton>
        </div>
      )}

      {paso === 'indicaciones' && (
        <div style={columna}>
          <h2 style={{ margin: 0, fontSize: theme.font.size.lg }}>Indicaciones para {paciente.nombre.split(' ')[0]}</h2>
          <p style={{ margin: 0, color: theme.colors.textoSuave, fontSize: theme.font.size.md }}>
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
          <Boton
            variante="primario"
            ancho="completo"
            disabled={!indicaciones.trim()}
            onClick={() => guardar(`/paciente/${paciente.id}`, indicaciones.trim())}
          >
            Aprobar y enviar
          </Boton>
          <Boton variante="secundario" ancho="completo" onClick={() => setPaso('revisar')}>Volver a la ficha</Boton>
        </div>
      )}
    </main>
  )
}

export default function Atencion() {
  const { pacienteId } = useParams()
  const navigate = useNavigate()
  const { obtenerPaciente, cargando } = useEstado()
  const paciente = pacienteId ? obtenerPaciente(pacienteId) : undefined

  if (!paciente) {
    return (
      <main style={{ maxWidth: theme.anchoMax, margin: '0 auto', ...columna }}>
        <p role="alert" style={{ ...avisoRojo, textAlign: 'center', fontWeight: theme.font.weight.bold }}>No encontramos a este paciente</p>
        <Boton variante="primario" ancho="completo" onClick={() => navigate('/')}>Volver al inicio</Boton>
      </main>
    )
  }
  // Los estados iniciales de AtencionPaciente se fijan una sola vez: si monta antes de que
  // llegue la ficha guardada, la atención ya hecha queda como si nunca se hubiera dictado.
  if (cargando) {
    return (
      <main style={{ maxWidth: theme.anchoMax, margin: '0 auto', ...columna }}>
        <p role="status" aria-busy="true" style={panel}>Cargando la atención…</p>
      </main>
    )
  }
  return <AtencionPaciente key={paciente.id} paciente={paciente} />
}
