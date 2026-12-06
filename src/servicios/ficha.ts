import type { Ficha, Paciente } from '../types'

// Red de respaldo para la demo: si /api/ficha se cae en vivo, el flujo sigue con el caso de ejemplo.
export const USAR_EJEMPLO_SI_FALLA_API = true

function fichaEjemplo(paciente: Paciente, transcripcion: string): Ficha {
  if (paciente.id === 'luis-carrasco') {
    return {
      pacienteId: paciente.id,
      transcripcion,
      motivoConsulta: 'Mareo y zumbido de oídos desde ayer; sin tomar su enalapril hace 4 días',
      sintomas: ['Mareo desde ayer por la tarde', 'Zumbido de oídos', 'Sin dolor de pecho', 'Sin falta de aire'],
      signos: { paSistolica: 178, paDiastolica: 104, fc: 88, satO2: 96 },
      medicamentosActuales: [
        'Enalapril 10 mg cada 12 h (suspendido hace 4 días)',
        'Metformina 850 mg cada 12 h',
        'Aspirina 100 mg al día',
      ],
      alertas: [
        {
          senal: 'Presión arterial muy alta',
          razon: '178/104 repetida en paciente de 78 años con infarto previo',
          severidad: 'roja',
          fuente: 'regla',
        },
        {
          senal: 'Dejó el antihipertensivo hace 4 días',
          razon: 'Explica el alza de presión y el mareo; necesita ajuste y receta',
          severidad: 'amarilla',
          fuente: 'ia',
        },
      ],
      indicacionesPaciente: 'Siga con sus medicamentos de siempre. Si se siente peor, vuelva al centro de salud.',
      sugerencia: {
        derivar: true,
        prioridad: 'alta',
        especialidad: 'Medicina interna',
        justificacion:
          'Presión arterial muy alta con mareo en paciente con infarto previo. Necesita evaluación médica hoy. Decide el profesional.',
      },
    }
  }
  return {
    pacienteId: paciente.id,
    transcripcion,
    motivoConsulta: 'Por completar',
    sintomas: [],
    signos: {},
    medicamentosActuales: paciente.medicamentos,
    alertas: [],
    indicacionesPaciente: 'Siga con sus medicamentos de siempre. Si se siente peor, vuelva al centro de salud.',
    sugerencia: {
      derivar: false,
      prioridad: 'baja',
      especialidad: 'Medicina general',
      justificacion: 'Sin señales de alarma en lo dictado. Revisa y completa antes de cerrar.',
    },
  }
}

export async function pedirFicha(paciente: Paciente, transcripcion: string): Promise<{ ficha: Ficha; esEjemplo: boolean }> {
  try {
    const respuesta = await fetch('/api/ficha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paciente, transcripcion }),
      signal: AbortSignal.timeout(30_000),
    })
    if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status}`)
    const ficha = (await respuesta.json()) as Ficha
    if (!ficha?.sugerencia) throw new Error('Ficha mal formada')
    return { ficha, esEjemplo: false }
  } catch (error) {
    if (USAR_EJEMPLO_SI_FALLA_API) return { ficha: fichaEjemplo(paciente, transcripcion), esEjemplo: true }
    throw error
  }
}
