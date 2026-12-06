import { useState, type CSSProperties, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Circle, CircleCheck, Mic } from 'lucide-react'
import Aviso, { PanelEstado } from '../componentes/Aviso'
import Boton from '../componentes/Boton'
import { Tarjeta } from '../componentes/Grupo'
import Pantalla from '../componentes/Pantalla'
import { campo } from '../componentes/estilos'
import { useEstado } from '../estado/contexto'
import { useDictado } from '../estado/useDictado'
import { formatearRut, rutValido } from '../estado/rut'
import redSalud from '../../data/red-salud.json'
import { theme } from '../theme'
import type { Paciente } from '../types'

type Paso = 'dictar' | 'cargando' | 'revisar'

const GUIA: { texto: string; ejemplo: string; re: RegExp }[] = [
  { texto: 'Nombre, edad y sexo', ejemplo: '«se llama Juan Pérez, 45 años, hombre»', re: /\b(se llama|nombre|señora|señor|don|doña)\b.*\d+\s*años|\d+\s*años.*\b(se llama|nombre)\b/i },
  { texto: 'Dónde vive y su teléfono', ejemplo: '«vive en El Peumo, teléfono 9 1234 5678»', re: /vive en.*9[\s-]*\d{4}[\s-]*\d{4}|9[\s-]*\d{4}[\s-]*\d{4}.*vive en/i },
  { texto: 'Enfermedades y remedios', ejemplo: '«es hipertenso, toma losartán 50 mg»', re: /\btoma\b/i },
  { texto: 'Alergias', ejemplo: '«alérgico a la penicilina» o «no tiene alergias»', re: /al[eé]rgic|alergias/i },
  { texto: 'Un familiar y su teléfono', ejemplo: '«su hija Marta Pérez, 9 8765 4321»', re: /\b(su|la|el)\s+(hija|hijo|esposa|esposo|marido|madre|mamá|padre|papá|hermana|hermano|pareja|nieta|nieto)\b/i },
]

interface Formulario {
  nombre: string
  edad: string
  sexo: '' | 'F' | 'M'
  localidad: string
  telefono: string
  antecedentes: string
  medicamentos: string
  alergias: string
  familiarNombre: string
  familiarRelacion: string
  familiarTelefono: string
}

interface Extraido {
  nombre: string
  edad: number | null
  sexo: '' | 'F' | 'M'
  localidad: string
  telefono: string
  antecedentes: string[]
  medicamentos: string[]
  alergias: string[]
  contactoFamiliar: { nombre: string; relacion: string; telefono: string }
}

const VACIO: Formulario = {
  nombre: '', edad: '', sexo: '', localidad: '', telefono: '', antecedentes: '', medicamentos: '', alergias: '',
  familiarNombre: '', familiarRelacion: '', familiarTelefono: '',
}

const lineas = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean)

const etiqueta: CSSProperties = { display: 'flex', flexDirection: 'column', gap: theme.space.xs, minWidth: 0, fontSize: theme.font.size.subhead, color: theme.colors.textoSuave }
const columna: CSSProperties = { display: 'flex', flexDirection: 'column', gap: theme.space.md }

// El teléfono y el familiar son obligatorios: el mensaje y el aviso de la derivación llegan ahí.
function faltantes(f: Formulario) {
  const edad = Number(f.edad)
  return [
    !f.nombre.trim() && 'nombre',
    (!f.edad || !Number.isInteger(edad) || edad < 0 || edad > 120) && 'edad',
    !f.sexo && 'sexo',
    !f.telefono.trim() && 'teléfono',
    !f.familiarNombre.trim() && 'nombre del familiar',
    !f.familiarRelacion.trim() && 'relación del familiar',
    !f.familiarTelefono.trim() && 'teléfono del familiar',
  ].filter((x): x is string => !!x)
}

function Campo({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <label style={etiqueta}>
      {nombre}
      {children}
    </label>
  )
}

export default function Inscribir() {
  const navigate = useNavigate()
  // El RUT viaja en el estado de la navegación, no en la URL: así no queda en el historial ni en los registros.
  const rut = formatearRut((useLocation().state as { rut?: string } | null)?.rut ?? '')
  const { inscribirPaciente } = useEstado()
  const [paso, setPaso] = useState<Paso>('dictar')
  const [texto, setTexto] = useState('')
  const [form, setForm] = useState<Formulario>(VACIO)
  const [error, setError] = useState('')
  const [intentado, setIntentado] = useState(false)
  const dictado = useDictado((t) => setTexto((previo) => (previo ? `${previo} ${t}` : t)))
  const volver = () => navigate('/', { replace: true })

  if (!rutValido(rut)) {
    return (
      <Pantalla
        titulo="Inscribir paciente"
        atras={{ onClick: volver, texto: 'Volver al inicio' }}
        pie={<Boton variante="primario" ancho="completo" onClick={() => navigate('/pacientes', { replace: true, state: { buscarRut: true } })}>Buscar por RUT</Boton>}
      >
        <PanelEstado>Primero busca su RUT: así sabemos que no está inscrito.</PanelEstado>
      </Pantalla>
    )
  }

  async function armar() {
    dictado.detener()
    setPaso('cargando')
    setError('')
    try {
      const resp = await fetch('/api/inscripcion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto }) })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const d = (await resp.json()) as Extraido
      setForm({
        nombre: d.nombre, edad: d.edad === null ? '' : String(d.edad), sexo: d.sexo, localidad: d.localidad, telefono: d.telefono,
        antecedentes: d.antecedentes.join('\n'), medicamentos: d.medicamentos.join('\n'), alergias: d.alergias.join('\n'),
        familiarNombre: d.contactoFamiliar.nombre, familiarRelacion: d.contactoFamiliar.relacion, familiarTelefono: d.contactoFamiliar.telefono,
      })
    } catch {
      // Sin respuesta se sigue igual: el formulario se llena a mano.
      setError('No pudimos ordenar el dictado. Completa los datos a mano.')
    }
    setPaso('revisar')
  }

  function inscribir() {
    setIntentado(true)
    if (faltantes(form).length) return
    const paciente: Paciente = {
      id: `pac-${crypto.randomUUID().slice(0, 8)}`,
      rut,
      nombre: form.nombre.trim(),
      edad: Number(form.edad),
      sexo: form.sexo as 'F' | 'M',
      localidad: form.localidad.trim() || 'Sin registrar',
      telefono: form.telefono.trim(),
      contactoFamiliar: { nombre: form.familiarNombre.trim(), relacion: form.familiarRelacion.trim(), telefono: form.familiarTelefono.trim() },
      antecedentes: lineas(form.antecedentes),
      medicamentos: lineas(form.medicamentos),
      alergias: lineas(form.alergias),
    }
    inscribirPaciente(paciente)
    navigate(`/atencion/${paciente.id}`, { replace: true })
  }

  const cambiar = (clave: keyof Formulario) => (e: { target: { value: string } }) => setForm({ ...form, [clave]: e.target.value })
  const falta = intentado ? faltantes(form) : []
  const vacio = !texto.trim() && !dictado.escuchando
  const escuchado = `${texto} ${dictado.parcial}`

  let pie: ReactNode = null
  if (paso === 'dictar') {
    pie = (
      <Boton variante="primario" ancho="completo" disabled={texto.trim().length < 10} onClick={() => void armar()}>
        Armar inscripción
      </Boton>
    )
  } else if (paso === 'revisar') {
    pie = <Boton variante="primario" ancho="completo" onClick={inscribir}>Inscribir y atender</Boton>
  }

  return (
    <Pantalla
      rol="Vista del profesional"
      titulo="Inscribir paciente"
      subtitulo={`RUT ${rut} · ${redSalud.posta.nombre}`}
      atras={{ onClick: paso === 'revisar' ? () => setPaso('dictar') : volver, texto: paso === 'revisar' ? 'Volver a dictar' : 'Volver al inicio' }}
      pie={pie}
    >
      <div style={{ ...columna, gap: theme.space.lg }}>
        {paso === 'dictar' && (
          <>
            <Tarjeta>
              <div style={{ display: 'flex', flexDirection: 'column', gap: theme.space.fila, padding: theme.space.md }}>
                <h2 style={{ margin: 0, fontSize: theme.font.size.footnote, fontWeight: theme.font.weight.medium, color: theme.colors.textoSuave }}>Qué decir</h2>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: theme.space.fila, margin: 0, padding: 0, listStyle: 'none' }}>
                  {GUIA.map(({ texto: punto, ejemplo, re }) => {
                    const listo = re.test(escuchado)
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

            {dictado.soportado ? (
              <Boton variante={vacio ? 'primario' : 'secundario'} ancho="completo" onClick={dictado.escuchando ? dictado.detener : dictado.iniciar}>
                <Mic size={theme.icono.md} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: theme.space.sm }} />
                {dictado.escuchando ? 'Detener dictado' : vacio ? 'Dictar los datos' : 'Seguir dictando'}
              </Boton>
            ) : (
              <Aviso tono="gris">Este navegador no permite dictar. Escribe los datos a mano.</Aviso>
            )}
            {dictado.parcial && (
              <p aria-live="polite" style={{ margin: 0, fontSize: theme.font.size.title3, fontStyle: 'italic' }}>{dictado.parcial}</p>
            )}
            {dictado.error && <Aviso tono="rojo" role="alert">{dictado.error}</Aviso>}
            <label style={{ ...etiqueta, fontSize: theme.font.size.footnote, fontWeight: theme.font.weight.medium }}>
              Lo que se escuchó (puedes corregirlo o escribir)
              <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={5} style={{ ...campo, resize: 'vertical' }} />
            </label>
            <button
              type="button"
              className="pulsable"
              onClick={() => setPaso('revisar')}
              style={{ alignSelf: 'center', minHeight: theme.touchMin, padding: `0 ${theme.space.md}`, border: 0, background: 'none', color: theme.colors.primario, fontFamily: 'inherit', fontSize: theme.font.size.callout, cursor: 'pointer' }}
            >
              Llenar el formulario a mano
            </button>
          </>
        )}

        {paso === 'cargando' && (
          <PanelEstado role="status" aria-busy="true" style={{ minHeight: theme.alto.esqueletoFicha }}>
            Ordenando los datos…
          </PanelEstado>
        )}

        {paso === 'revisar' && (
          <>
            {error && <Aviso tono="naranja" role="alert">{error}</Aviso>}
            <p style={{ margin: 0, fontSize: theme.font.size.callout, color: theme.colors.textoSuave }}>
              Revisa lo que entendió el asistente y corrige lo que haga falta. En producción, nombre, edad y sexo llegan solos desde el RUT.
            </p>
            <Tarjeta>
              <div style={{ ...columna, padding: theme.space.md }}>
                <Campo nombre="Nombre completo"><input value={form.nombre} onChange={cambiar('nombre')} style={campo} autoComplete="off" /></Campo>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: theme.space.md }}>
                  <Campo nombre="Edad"><input value={form.edad} onChange={cambiar('edad')} inputMode="numeric" style={campo} /></Campo>
                  <Campo nombre="Sexo">
                    <select value={form.sexo} onChange={cambiar('sexo')} style={campo}>
                      <option value="">Elegir</option>
                      <option value="F">Femenino</option>
                      <option value="M">Masculino</option>
                    </select>
                  </Campo>
                </div>
                <Campo nombre="Localidad"><input value={form.localidad} onChange={cambiar('localidad')} style={campo} /></Campo>
                <Campo nombre="Teléfono del paciente"><input value={form.telefono} onChange={cambiar('telefono')} inputMode="tel" placeholder="+56 9 1234 5678" style={campo} /></Campo>
                <Campo nombre="Enfermedades (una por línea)"><textarea value={form.antecedentes} onChange={cambiar('antecedentes')} rows={2} style={{ ...campo, resize: 'vertical' }} /></Campo>
                <Campo nombre="Medicamentos (uno por línea)"><textarea value={form.medicamentos} onChange={cambiar('medicamentos')} rows={2} style={{ ...campo, resize: 'vertical' }} /></Campo>
                <Campo nombre="Alergias (una por línea, vacío si no tiene)"><textarea value={form.alergias} onChange={cambiar('alergias')} rows={2} style={{ ...campo, resize: 'vertical' }} /></Campo>
              </div>
            </Tarjeta>
            <Tarjeta>
              <div style={{ ...columna, padding: theme.space.md }}>
                <h2 style={{ margin: 0, fontSize: theme.font.size.headline, fontWeight: theme.font.weight.semibold }}>Familiar de contacto</h2>
                <Campo nombre="Nombre"><input value={form.familiarNombre} onChange={cambiar('familiarNombre')} style={campo} /></Campo>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: theme.space.md }}>
                  <Campo nombre="Relación"><input value={form.familiarRelacion} onChange={cambiar('familiarRelacion')} placeholder="Hija" style={campo} /></Campo>
                  <Campo nombre="Teléfono"><input value={form.familiarTelefono} onChange={cambiar('familiarTelefono')} inputMode="tel" style={campo} /></Campo>
                </div>
              </div>
            </Tarjeta>
            {falta.length > 0 && (
              <Aviso tono="rojo" role="alert">Falta: {falta.join(', ')}.</Aviso>
            )}
          </>
        )}
      </div>
    </Pantalla>
  )
}
