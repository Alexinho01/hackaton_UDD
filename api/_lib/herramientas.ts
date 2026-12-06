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
}

// El estado de "ya dije que no hay cupo" vive en la closure: una derivación nueva parte de cero.
export function crearHerramientas() {
  let sinCupoEmitido = false

  return {
    async buscarHospital(especialidad: string, prioridad: Prioridad): Promise<Hospital[]> {
      await demora()
      const esp = especialidad.toLowerCase()
      const coincide = (h: Hospital) => h.especialidades.some((e) => e.toLowerCase().includes(esp))
      const urgencia = (h: Hospital) => h.especialidades.includes('Urgencia 24 h')
      const candidatos = hospitales.filter((h) => coincide(h) || (prioridad === 'alta' && urgencia(h)))
      return candidatos.length ? candidatos : hospitales
    },

    async pedirHora(hospitalId: string, prioridad: Prioridad): Promise<ResultadoHora> {
      await demora()
      const hospital = hospitales.find((h) => h.id === hospitalId)
      if (!hospital) return { ok: false, motivo: 'Hospital no encontrado en la red' }
      if (prioridad === 'alta' && hospital.id === hospitales[0].id && !sinCupoEmitido) {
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
      const medio = medios.find((m) => m.disponibleParaUrgencia === (prioridad === 'alta')) ?? medios[0]
      const salida = new Date(new Date(hora).getTime() - (hospital.minutosDesdePosta + 15) * MIN).toISOString()
      return { tipo: medio.tipo, salida, telefono: medio.telefono, detalle: medio.horarios }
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
      const motivo = ficha.motivoConsulta.toLowerCase()
      const apertura =
        ficha.sugerencia.prioridad === 'alta'
          ? `Hola ${nombre}. Por lo que nos contó hoy (${motivo}), es importante que lo vea un médico hoy mismo. No es un diagnóstico: lo va a evaluar el equipo del hospital.`
          : `Hola ${nombre}. Por lo que nos contó hoy (${motivo}), queremos que lo vea un médico con más calma. No es un diagnóstico: lo va a evaluar el equipo del hospital.`
      return [
        apertura,
        `Lo esperan en el ${hospital.nombre}, ${hospital.direccion}, el ${formatoDia(hora)} a las ${formatoHora(hora)}.`,
        `Va a llegar en ${traslado.tipo.toLowerCase()}, que sale de la posta a las ${formatoHora(traslado.salida)}. Avisamos a ${paciente.contactoFamiliar.nombre} (${paciente.contactoFamiliar.relacion.toLowerCase()}).`,
        `Siga tomando sus medicamentos de siempre${meds}, salvo que el médico le diga otra cosa. Lleve esos remedios y su carnet.`,
        `Cualquier duda, llame a la posta: ${posta.telefono}.`,
      ].join('\n\n')
    },
  }
}

export const definicionesHerramientas = [
  { name: 'buscar_hospital', description: 'Busca hospitales de la red que atiendan la especialidad, ordenados del más cercano al más lejano.' },
  { name: 'pedir_hora', description: 'Pide una hora de atención en un hospital. Puede responder sin cupo; en ese caso hay que probar otro hospital.' },
  { name: 'coordinar_traslado', description: 'Reserva el traslado desde la posta al hospital para llegar a la hora confirmada.' },
  { name: 'avisar_familiar', description: 'Avisa al contacto familiar del paciente con un resumen corto.' },
  { name: 'enviar_a_medico', description: 'Envía la ficha al médico del hospital de destino.' },
  { name: 'redactar_mensaje_paciente', description: 'Redacta el mensaje en palabras simples para el paciente: por qué lo derivan, dónde, cuándo, cómo llega y qué hacer con sus remedios.' },
] as const

export type Herramientas = ReturnType<typeof crearHerramientas>
export type { Hospital }
