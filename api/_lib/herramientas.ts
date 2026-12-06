import type { Ficha, Paciente, Prioridad } from '../../src/types.js'
import redSalud from '../../data/red-salud.json' with { type: 'json' }
import traslados from '../../data/traslados.json' with { type: 'json' }

interface Hospital {
  id: string
  nombre: string
  complejidad: string
  minutosDesdePosta: number
  telefono: string
  direccion: string
  especialidades: string[]
}
interface Medio {
  id: string
  tipo: string
  telefono: string
  disponibleParaUrgencia: boolean
  horarios: string
}

const hospitales: Hospital[] = [...redSalud.hospitales].sort((a, b) => a.minutosDesdePosta - b.minutosDesdePosta)
const medios: Medio[] = traslados
export const posta = redSalud.posta

const demora = () => new Promise((r) => setTimeout(r, 500 + Math.random() * 1000))
const REGION = 'America/Santiago'
const MIN = 60_000
const horaSantiago = (t: number) =>
  Number(new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', hour: 'numeric', hourCycle: 'h23' }).format(t))

// Instante UTC de una hora de pared en Santiago (dos pasadas por el cambio de horario).
function santiagoAUtc(y: number, mes: number, d: number, hh: number, mm: number) {
  const pared = Date.UTC(y, mes, d, hh, mm)
  let t = pared
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone: REGION, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
        .formatToParts(t)
        .map((x) => [x.type, Number(x.value)]),
    )
    t = pared - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t)
  }
  return t
}
const diaSemanaSantiago = (t: number) =>
  ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-US', { timeZone: REGION, weekday: 'short' }).format(t))

const fechaSantiago = (t: number) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: REGION, year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(t)
      .map((x) => [x.type, Number(x.value)]),
  )
const inicioDelDia = (t: number) => {
  const p = fechaSantiago(t)
  return santiagoAUtc(p.year, p.month - 1, p.day, 0, 0)
}

// El horario del furgón vive como texto en traslados.json ("07:30, 10:00 y 14:30 de lunes a viernes");
// se lee de ahí para no duplicarlo. Devuelve la próxima salida desde `desde`, en ese mismo día, o null.
function proximaSalida(medio: Medio, desde: number): number | null {
  const soloHabiles = /lunes a viernes/i.test(medio.horarios)
  const dia = diaSemanaSantiago(desde)
  if (soloHabiles && (dia === 0 || dia === 6)) return null
  const p = fechaSantiago(desde)
  const salidas = [...medio.horarios.matchAll(/(\d{1,2}):(\d{2})/g)]
    .map(([, hh, mm]) => santiagoAUtc(p.year, p.month - 1, p.day, Number(hh), Number(mm)))
    .filter((t) => t > desde)
    .sort((a, b) => a - b)
  return salidas[0] ?? null
}

export const formatoHora = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: REGION })
const formatoDia = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: REGION })

export type ResultadoHora = { ok: true; hora: string } | { ok: false; motivo: string }
export interface Traslado {
  tipo: string
  salida: string
  telefono: string
  detalle: string
  // Hora de atención ajustada si la salida del furgón obligó a moverla.
  hora: string
}

// El estado de "ya dije que no hay cupo" vive en la closure: una derivación nueva parte de cero.
export function crearHerramientas() {
  let sinCupoEmitido = false

  return {
    async buscarHospital(especialidad: string, prioridad: Prioridad): Promise<Hospital[]> {
      await demora()
      // En ambos sentidos y sin tildes: la IA puede pedir "Ginecología y obstetricia" y el hospital anotar "Obstetricia".
      const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
      const esp = sinTildes(especialidad)
      const coincide = (h: Hospital) => h.especialidades.some((e) => esp.includes(sinTildes(e)) || sinTildes(e).includes(esp))
      const urgencia = (h: Hospital) => h.especialidades.includes('Urgencia 24 h')
      // Primero los que tienen la especialidad; en prioridad alta, después cualquier urgencia como respaldo,
      // de mayor a menor complejidad: sin cupo en cardiología, el paciente va a un hospital antes que a un SAR.
      const nivel = (h: Hospital) => ({ alta: 0, media: 1 } as Record<string, number>)[h.complejidad] ?? 2
      const conEspecialidad = hospitales.filter(coincide)
      const respaldo = prioridad === 'alta' ? hospitales.filter((h) => !coincide(h) && urgencia(h)).sort((a, b) => nivel(a) - nivel(b)) : []
      const candidatos = [...conEspecialidad, ...respaldo]
      return candidatos.length ? candidatos : hospitales
    },

    async pedirHora(hospitalId: string, prioridad: Prioridad): Promise<ResultadoHora> {
      await demora()
      const hospital = hospitales.find((h) => h.id === hospitalId)
      if (!hospital) return { ok: false, motivo: 'Hospital no encontrado en la red' }
      // Guion de la demo: en prioridad alta el primer hospital consultado no tiene cupo, para mostrar el reintento.
      if (prioridad === 'alta' && !sinCupoEmitido) {
        sinCupoEmitido = true
        return { ok: false, motivo: `Sin cupo de urgencia en ${hospital.nombre}` }
      }
      const margen = (hospital.minutosDesdePosta + 45) * MIN
      const bloque = 30 * MIN
      let hora = Math.ceil((Date.now() + margen) / bloque) * bloque
      // Urgencia atiende 24 h; lo programado no se agenda de noche: pasa a las 09:00 siguientes.
      if (prioridad !== 'alta') {
        const fueraDeHorario = (t: number) => {
          const h = horaSantiago(t)
          return h < 8 || h >= 20
        }
        if (fueraDeHorario(hora)) {
          while (!(horaSantiago(hora) === 9 && new Date(hora).getUTCMinutes() === 0)) hora += bloque
        }
      }
      return { ok: true, hora: new Date(hora).toISOString() }
    },

    async coordinarTraslado(hospital: Hospital, hora: string, prioridad: Prioridad): Promise<Traslado> {
      await demora()
      const viaje = (hospital.minutosDesdePosta + 15) * MIN
      const llegada = new Date(hora).getTime()
      const ambulancia = medios.find((m) => m.disponibleParaUrgencia) ?? medios[0]
      const furgon = medios.find((m) => !m.disponibleParaUrgencia)
      const enAmbulancia = (nota?: string): Traslado => ({
        tipo: ambulancia.tipo,
        salida: new Date(llegada - viaje).toISOString(),
        telefono: ambulancia.telefono,
        detalle: nota ? `${nota}. ${ambulancia.horarios}` : ambulancia.horarios,
        hora,
      })
      if (prioridad === 'alta' || !furgon) return enAmbulancia()
      // Se mira el día de la atención: si pedir_hora la pasó a mañana, el furgón de mañana sirve.
      const desde = Math.max(Date.now(), inicioDelDia(llegada))
      const salida = proximaSalida(furgon, desde)
      if (salida === null) {
        const dia = diaSemanaSantiago(desde)
        const motivo = dia === 0 || dia === 6 ? 'El furgón no sale los fines de semana' : 'El furgón ya no tiene salidas hoy'
        return enAmbulancia(`${motivo}; va en ${ambulancia.tipo.toLowerCase()}`)
      }
      // Si el furgón llega después de la hora pedida, la atención se corre a su llegada.
      const bloque = 30 * MIN
      const horaFinal = Math.max(llegada, Math.ceil((salida + viaje) / bloque) * bloque)
      return {
        tipo: furgon.tipo,
        salida: new Date(salida).toISOString(),
        telefono: furgon.telefono,
        detalle: `Salida programada de las ${formatoHora(new Date(salida).toISOString())}, de lunes a viernes.`,
        hora: new Date(horaFinal).toISOString(),
      }
    },

    async avisarFamiliar(contacto: Paciente['contactoFamiliar'], resumen: string) {
      await demora()
      return { canal: 'WhatsApp', destinatario: contacto.nombre, telefono: contacto.telefono, resumen }
    },

    async enviarAMedico(hospital: Hospital, ficha: Ficha) {
      await demora()
      return { destino: hospital.nombre, folio: `FD-${ficha.pacienteId.slice(0, 3).toUpperCase()}-${Date.now() % 100000}` }
    },

    async redactarMensajePaciente(paciente: Paciente, ficha: Ficha, hospital: Hospital, hora: string, traslado: Traslado) {
      await demora()
      const nombre = paciente.nombre.split(' ')[0]
      const meds = paciente.medicamentos.length ? ` (${paciente.medicamentos.join(', ')})` : ''
      // Solo la primera letra: bajar todo rompe unidades como "°C".
      const motivo = ficha.motivoConsulta.charAt(0).toLowerCase() + ficha.motivoConsulta.slice(1)
      const urgente = ficha.sugerencia.prioridad === 'alta'
      const lugar = `${hospital.nombre}, ${hospital.direccion}, el ${formatoDia(hora)} a las ${formatoHora(hora)}`
      const llegada = `${traslado.tipo.toLowerCase()}, que sale de ${posta.nombre} a las ${formatoHora(traslado.salida)}`
      const aviso = 'No es un diagnóstico: la evaluación la hace el equipo del hospital.'
      const lo = paciente.sexo === 'F' ? 'la' : 'lo'
      // A un menor se le escribe a su familiar de contacto, y de él se habla en tercera persona.
      if (paciente.edad < 15) {
        const familiar = paciente.contactoFamiliar.nombre.split(' ')[0]
        return [
          `Hola ${familiar}. Por lo que vimos hoy en ${nombre} (${motivo}), es importante que un médico vea a ${nombre} ${urgente ? 'hoy mismo' : 'con más calma'}. ${aviso}`,
          `A ${nombre} ${lo} esperan en ${lugar}.`,
          `${nombre} va a llegar en ${llegada}.`,
          `Que siga con sus medicamentos de siempre${meds}, salvo que el médico indique otra cosa. Lleven esos remedios y su carnet.`,
          `Cualquier duda, llamen a ${posta.nombre} al ${posta.telefono}.`,
        ].join('\n\n')
      }
      return [
        `Hola ${nombre}. Por lo que nos contó hoy (${motivo}), ${urgente ? `es importante que ${lo} vea un médico hoy mismo` : `queremos que ${lo} vea un médico con más calma`}. ${aviso}`,
        `${lo === 'la' ? 'La' : 'Lo'} esperan en el ${lugar}.`,
        `Va a llegar en ${llegada}. Avisamos a ${paciente.contactoFamiliar.nombre} (${paciente.contactoFamiliar.relacion.toLowerCase()}).`,
        `Siga tomando sus medicamentos de siempre${meds}, salvo que el médico le diga otra cosa. Lleve esos remedios y su carnet.`,
        `Cualquier duda, llame a ${posta.nombre} al ${posta.telefono}.`,
      ].join('\n\n')
    },
  }
}

export const definicionesHerramientas = [
  { name: 'buscar_hospital', description: 'Busca hospitales de la red: primero los que atienden la especialidad, del más cercano al más lejano; en prioridad alta agrega otras urgencias como respaldo.' },
  { name: 'pedir_hora', description: 'Pide una hora de atención en un hospital. Puede responder sin cupo; en ese caso hay que probar otro hospital.' },
  { name: 'coordinar_traslado', description: 'Reserva el traslado desde el centro de salud al hospital para llegar a la hora confirmada.' },
  { name: 'avisar_familiar', description: 'Avisa al contacto familiar del paciente con un resumen corto.' },
  { name: 'enviar_a_medico', description: 'Envía la ficha al médico del hospital de destino.' },
  { name: 'redactar_mensaje_paciente', description: 'Redacta el mensaje en palabras simples para el paciente: por qué lo derivan, dónde, cuándo, cómo llega y qué hacer con sus remedios.' },
] as const

export type Herramientas = ReturnType<typeof crearHerramientas>
export type { Hospital }
