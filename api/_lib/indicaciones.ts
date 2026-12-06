import type { Ficha, Paciente } from '../../src/types.js'
import redSalud from '../../data/red-salud.json' with { type: 'json' }

const { nombre: centro, telefono } = redSalud.posta

// [motivo, señales para el adulto, señales para el adulto responsable de un menor]
const SENALES: [RegExp, string, string][] = [
  [/fiebre/, 'Si la fiebre no baja, le cuesta respirar o nota mucho decaimiento, vaya a urgencia',
    'Si la fiebre no le baja, le cuesta respirar o lo nota muy decaído, llévelo a urgencia'],
  [/diabetes|glicemia/, 'Si tiene mucha sed, orina mucho, ve borroso o la glicemia le sale muy alta, venga antes; si nota confusión o mucho decaimiento, vaya a urgencia',
    'Si tiene mucha sed, orina mucho, ve borroso o la glicemia le sale muy alta, vuelva antes; si está muy decaído o confundido, llévelo a urgencia'],
  [/presi[oó]n|hipertensi/, 'Si tiene dolor de pecho, mareo fuerte o dolor de cabeza muy intenso, vaya a urgencia',
    'Si tiene dolor de pecho, mareo fuerte o dolor de cabeza muy intenso, llévelo a urgencia'],
]
const GENERICA = ['Si se siente peor o aparece algo nuevo, venga antes o vaya a urgencia', 'Si empeora o aparece algo nuevo, vuelva antes o llévelo a urgencia']

const primerNombre = (n: string) => n.split(' ')[0]
// "Metformina 850 mg cada 12 h" -> "metformina"
const remedio = (m: string) => m.split(' ')[0].toLowerCase()

// Plantilla sin IA. No receta ni diagnostica: solo repite lo que el paciente ya toma.
export function indicacionesPaciente(ficha: Ficha, paciente: Paciente): string {
  const menor = paciente.edad < 15
  const lo = paciente.sexo === 'F' ? 'la' : 'lo'
  const nombre = primerNombre(paciente.nombre)
  const saludo = `Hola ${primerNombre(menor ? paciente.contactoFamiliar.nombre : paciente.nombre)}`
  const contacto = `Cualquier duda, llame a ${centro} al ${telefono}.`
  if (ficha.sugerencia.derivar) {
    return `${saludo}. ${menor ? `A ${nombre} ${lo}` : lo === 'la' ? 'La' : 'Lo'} derivamos para que ${lo} vea un médico. Por este mismo chat le enviamos la hora y el lugar. ${contacto}`
  }
  const contexto = `${ficha.motivoConsulta} ${ficha.sintomas.join(' ')} ${paciente.antecedentes.join(' ')}`.toLowerCase()
  const [, adulto, responsable] = SENALES.find(([re]) => re.test(contexto)) ?? ['', ...GENERICA]
  const lista = ficha.medicamentosActuales.map(remedio)
  const remedios = lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : lista[0]
  const seguir = !remedios ? 'Siga con su rutina de siempre.' : `${menor ? `${nombre} sigue` : 'Siga'} con ${remedios} como hasta ahora.`
  const estado = menor ? `La atención de ${nombre} salió sin señales de alarma.` : 'Su control salió sin señales de alarma.'
  return `${saludo}. ${estado} ${seguir} Pida su próxima hora de control en ${centro}. ${menor ? responsable : adulto}. ${contacto}`
}
