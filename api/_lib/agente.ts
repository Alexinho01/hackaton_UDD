import type OpenAI from 'openai'
import type { Derivacion, Ficha, Paciente, PasoDerivacion } from '../../src/types.js'
import { crearHerramientas, definicionesHerramientas, formatoHora, type Hospital, type Traslado } from './herramientas.js'
import { getClient, iaDisponible, modelo } from './ia.js'

export type Emitir = (paso: PasoDerivacion) => void

const MAX_VUELTAS = 12
// Tope de la parte con IA; el resto del presupuesto (maxDuration 60 s en vercel.json) queda para el orden fijo.
const PRESUPUESTO_IA_MS = 35_000

const SYSTEM = `Coordinas la derivación de un paciente desde un centro de salud de primera línea en Chile (una posta rural), con las herramientas disponibles. Orden lógico: buscar_hospital, pedir_hora, coordinar_traslado, avisar_familiar, enviar_a_medico y, al final, redactar_mensaje_paciente.
- Pide hora primero en el primer hospital de la lista de buscar_hospital: ya viene ordenada por especialidad y cercanía.
- Si pedir_hora responde sin cupo, prueba con otro hospital de la lista que entregó buscar_hospital.
- Si el paciente es menor de 15 años, el mensaje saluda a su familiar de contacto y habla del niño en tercera persona.
- No diagnostiques ni recetes: solo coordinas la logística.
- Termina cuando el mensaje al paciente esté redactado. Tu última respuesta de texto es un resumen de una línea.`

const parametrosHerramienta: Record<string, Record<string, unknown>> = {
  pedir_hora: {
    type: 'object',
    properties: { hospital_id: { type: 'string', description: 'id del hospital, tal como lo entregó buscar_hospital' } },
    required: ['hospital_id'],
  },
}
const sinParametros: Record<string, unknown> = { type: 'object', properties: {} }

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = definicionesHerramientas.map((d) => ({
  type: 'function',
  function: { name: d.name, description: d.description, parameters: parametrosHerramienta[d.name] ?? sinParametros },
}))

// Con IA, el modelo decide el orden llamando herramientas; si falla o no termina, el orden fijo completa lo que falte.
export async function ejecutarAgente(ficha: Ficha, paciente: Paciente, emitir: Emitir): Promise<Derivacion> {
  const h = crearHerramientas()
  const { prioridad, especialidad } = ficha.sugerencia
  const pasos: PasoDerivacion[] = []
  const est: { candidatos?: Hospital[]; hospital?: Hospital; hora?: string; traslado?: Traslado; familia?: boolean; medico?: boolean; texto?: string } = {}
  const probados = new Set<string>()
  let intentosHora = 0
  let idHora = ''

  const registrar = (p: PasoDerivacion) => {
    const i = pasos.findIndex((x) => x.id === p.id)
    if (i >= 0) pasos[i] = p
    else pasos.push(p)
    emitir(p)
  }
  const ejecutar = async <T>(id: string, tipo: PasoDerivacion['tipo'], enCurso: string, fn: () => Promise<T>, ok: (r: T) => Omit<PasoDerivacion, 'id' | 'tipo' | 'estado'>) => {
    registrar({ id, tipo, estado: 'en_curso', titulo: enCurso })
    try {
      const r = await fn()
      registrar({ id, tipo, estado: 'ok', ...ok(r) })
      return r
    } catch (e) {
      registrar({ id, tipo, estado: 'error', titulo: `Falló: ${enCurso.toLowerCase()}`, detalle: (e as Error).message })
      throw e
    }
  }

  const buscarHospital = () =>
    ejecutar('hospital', 'hospital', `Buscando hospital con ${especialidad}`, () => h.buscarHospital(especialidad, prioridad), (c) => ({
      titulo: `${c.length} hospital${c.length === 1 ? '' : 'es'} disponible${c.length === 1 ? '' : 's'} en la red`,
      detalle: c.map((x) => `${x.nombre} (${x.minutosDesdePosta} min)`).join(' · '),
    })).then((c) => (est.candidatos = c))

  // Devuelve true si consiguió hora. Sin cupo emite el reintento y deja que el llamador pruebe otro.
  const pedirHora = async (candidato: Hospital) => {
    const id = `hora-${++intentosHora}`
    idHora = id
    probados.add(candidato.id)
    registrar({ id, tipo: 'hora', estado: 'en_curso', titulo: `Pidiendo hora en ${candidato.nombre}` })
    const r = await h.pedirHora(candidato.id, prioridad)
    if (r.ok) {
      est.hospital = candidato
      est.hora = r.hora
      registrar({ id, tipo: 'hora', estado: 'ok', titulo: `Hora confirmada en ${candidato.nombre}, ${formatoHora(r.hora)}` })
      return r
    }
    const quedan = (est.candidatos ?? []).some((c) => !probados.has(c.id))
    registrar({
      id,
      tipo: 'hora',
      estado: quedan ? 'reintento' : 'error',
      titulo: r.motivo,
      detalle: quedan ? 'Probando con el siguiente hospital de la red.' : 'No quedan hospitales por probar.',
    })
    return r
  }

  const coordinarTraslado = (hospital: Hospital, hora: string) =>
    ejecutar('traslado', 'traslado', 'Coordinando traslado', () => h.coordinarTraslado(hospital, hora, prioridad), (t) => ({
      titulo: `${t.tipo} sale a las ${formatoHora(t.salida)}`,
      detalle: `${t.detalle}. Teléfono: ${t.telefono}`,
    })).then((t) => {
      est.traslado = t
      // Si el furgón movió la hora de atención, el paso de la hora tiene que decir lo mismo.
      if (t.hora !== est.hora) {
        est.hora = t.hora
        registrar({ id: idHora, tipo: 'hora', estado: 'ok', titulo: `Hora confirmada en ${hospital.nombre}, ${formatoHora(t.hora)}` })
      }
      return t
    })

  const avisarFamiliar = (hospital: Hospital, hora: string) =>
    ejecutar('familia', 'familia', `Avisando a ${paciente.contactoFamiliar.nombre}`, () =>
      h.avisarFamiliar(paciente.contactoFamiliar, `${paciente.nombre} va a ${hospital.nombre} a las ${formatoHora(hora)}.`), (a) => ({
      titulo: `${a.destinatario} avisada por ${a.canal}`,
      detalle: a.telefono,
    })).then(() => (est.familia = true))

  const enviarAMedico = (hospital: Hospital) =>
    ejecutar('medico', 'medico', `Enviando ficha a ${hospital.nombre}`, () => h.enviarAMedico(hospital, ficha), (m) => ({
      titulo: `Ficha recibida en ${m.destino}`,
      detalle: `Folio ${m.folio}`,
    })).then(() => (est.medico = true))

  const redactarMensaje = (hospital: Hospital, hora: string, traslado: Traslado) =>
    ejecutar('mensaje', 'mensaje', 'Redactando mensaje para el paciente', () => h.redactarMensajePaciente(paciente, ficha, hospital, hora, traslado), () => ({
      titulo: 'Mensaje listo para revisión',
      detalle: 'Lo aprueba el equipo de salud antes de enviarlo.',
    })).then((t) => (est.texto = t))

  // Cada herramienta devuelve lo que ve el modelo; los pasos de la pantalla los emiten las funciones de arriba.
  const llamar = async (nombre: string, args: { hospital_id?: string }): Promise<unknown> => {
    if (nombre === 'buscar_hospital') {
      const c = await buscarHospital()
      return c.map((x) => ({ id: x.id, nombre: x.nombre, minutos_desde_posta: x.minutosDesdePosta, especialidades: x.especialidades }))
    }
    if (nombre === 'pedir_hora') {
      if (est.hora && est.hospital) return { ok: true, hospital: est.hospital.nombre, hora: formatoHora(est.hora), nota: 'ya hay hora confirmada' }
      const candidato = est.candidatos?.find((c) => c.id === args.hospital_id)
      if (!candidato) return { error: 'hospital_id desconocido; usa un id de buscar_hospital' }
      const r = await pedirHora(candidato)
      return r.ok ? { ok: true, hospital: candidato.nombre, hora: formatoHora(r.hora) } : { ok: false, motivo: r.motivo }
    }
    if (!est.hospital || !est.hora) return { error: 'primero consigue una hora con pedir_hora' }
    if (nombre === 'coordinar_traslado') {
      const t = await coordinarTraslado(est.hospital, est.hora)
      return { tipo: t.tipo, salida: formatoHora(t.salida), hora_atencion: formatoHora(t.hora) }
    }
    if (nombre === 'avisar_familiar') {
      await avisarFamiliar(est.hospital, est.hora)
      return { ok: true }
    }
    if (nombre === 'enviar_a_medico') {
      await enviarAMedico(est.hospital)
      return { ok: true }
    }
    if (nombre === 'redactar_mensaje_paciente') {
      if (!est.traslado) return { error: 'primero coordina el traslado con coordinar_traslado' }
      await redactarMensaje(est.hospital, est.hora, est.traslado)
      return { ok: true }
    }
    return { error: `herramienta desconocida: ${nombre}` }
  }

  const completo = () => Boolean(est.hora && est.traslado && est.texto)

  async function loopIA() {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `Paciente: ${paciente.nombre}, ${paciente.edad} años, de ${paciente.localidad}. Motivo: ${ficha.motivoConsulta}.
Prioridad: ${prioridad}. Especialidad: ${especialidad}. Justificación: ${ficha.sugerencia.justificacion}
Coordina la derivación.`,
      },
    ]
    const limite = Date.now() + PRESUPUESTO_IA_MS
    for (let vuelta = 0; vuelta < MAX_VUELTAS && !completo() && Date.now() < limite; vuelta++) {
      const res = await getClient().chat.completions.create(
        { model: modelo(), messages, tools, tool_choice: 'auto' },
        { timeout: Math.min(20_000, limite - Date.now()), maxRetries: 0 },
      )
      const msg = res.choices[0]?.message
      if (!msg) throw new Error('La IA no respondió')
      messages.push(msg)
      const llamadas = (msg.tool_calls ?? []).filter((c) => c.type === 'function')
      if (!llamadas.length) return
      for (const c of llamadas) {
        console.log(`[agente] vuelta ${vuelta + 1}: ${c.function.name} ${c.function.arguments}`)
        let resultado: unknown
        try {
          resultado = await llamar(c.function.name, JSON.parse(c.function.arguments || '{}'))
        } catch (e) {
          resultado = { error: (e as Error).message }
        }
        messages.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(resultado) })
      }
    }
  }

  if (iaDisponible()) {
    try {
      await loopIA()
    } catch (e) {
      console.error('[agente] la IA falló:', e)
    }
    console.log(`[agente] modo=${completo() ? 'ia' : 'respaldo'}`)
  } else console.log('[agente] modo=respaldo (sin IA configurada)')

  // Orden fijo: salta lo que la IA ya hizo y completa lo que falte.
  const candidatos = est.candidatos ?? (await buscarHospital())
  for (const candidato of candidatos) {
    if (est.hora) break
    if (!probados.has(candidato.id)) await pedirHora(candidato)
  }
  if (!est.hospital || !est.hora) throw new Error('No se consiguió hora en ningún hospital de la red')
  const dest = est.hospital
  const traslado = est.traslado ?? (await coordinarTraslado(dest, est.hora))
  const hora = est.hora
  if (!est.familia) await avisarFamiliar(dest, hora)
  if (!est.medico) await enviarAMedico(dest)
  const texto = est.texto ?? (await redactarMensaje(dest, hora, traslado))

  return {
    id: `der-${Date.now()}`,
    ficha,
    hospital: dest.nombre,
    hora,
    traslado: { tipo: traslado.tipo, salida: traslado.salida },
    pasos,
    mensajePaciente: { texto, aprobado: false },
  }
}
