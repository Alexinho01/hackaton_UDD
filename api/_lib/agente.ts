import type { Derivacion, Ficha, Paciente, PasoDerivacion } from '../../src/types.ts'
import { crearHerramientas, formatoHora, type Hospital } from './herramientas.ts'

export type Emitir = (paso: PasoDerivacion) => void

// Versión sin Claude: orden fijo. TODO: reemplazar por Tool Runner con claude-opus-5-5 usando las mismas herramientas.
export async function ejecutarAgente(ficha: Ficha, paciente: Paciente, emitir: Emitir): Promise<Derivacion> {
  const h = crearHerramientas()
  const { prioridad, especialidad } = ficha.sugerencia
  const pasos: PasoDerivacion[] = []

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

  const candidatos = await ejecutar('hospital', 'hospital', `Buscando hospital con ${especialidad}`, () => h.buscarHospital(especialidad, prioridad), (c) => ({
    titulo: `${c.length} hospital${c.length === 1 ? '' : 'es'} disponible${c.length === 1 ? '' : 's'} en la red`,
    detalle: c.map((x) => `${x.nombre} (${x.minutosDesdePosta} min)`).join(' · '),
  }))

  let hospital: Hospital | undefined
  let hora = ''
  for (const [n, candidato] of candidatos.entries()) {
    const id = `hora-${n + 1}`
    registrar({ id, tipo: 'hora', estado: 'en_curso', titulo: `Pidiendo hora en ${candidato.nombre}` })
    const r = await h.pedirHora(candidato.id, prioridad)
    if (r.ok) {
      hospital = candidato
      hora = r.hora
      registrar({ id, tipo: 'hora', estado: 'ok', titulo: `Hora confirmada en ${candidato.nombre}, ${formatoHora(r.hora)}` })
      break
    }
    const quedan = n < candidatos.length - 1
    registrar({
      id,
      tipo: 'hora',
      estado: quedan ? 'reintento' : 'error',
      titulo: r.motivo,
      detalle: quedan ? 'Probando con el siguiente hospital de la red.' : 'No quedan hospitales por probar.',
    })
  }
  if (!hospital) throw new Error('No se consiguió hora en ningún hospital de la red')
  const dest = hospital

  const traslado = await ejecutar('traslado', 'traslado', 'Coordinando traslado', () => h.coordinarTraslado(dest, hora, prioridad), (t) => ({
    titulo: `${t.tipo} sale a las ${formatoHora(t.salida)}`,
    detalle: `${t.detalle}. Teléfono: ${t.telefono}`,
  }))

  await ejecutar('familia', 'familia', `Avisando a ${paciente.contactoFamiliar.nombre}`, () =>
    h.avisarFamiliar(paciente.contactoFamiliar, `${paciente.nombre} va a ${dest.nombre} a las ${formatoHora(hora)}.`), (a) => ({
    titulo: `${a.destinatario} avisada por ${a.canal}`,
    detalle: a.telefono,
  }))

  await ejecutar('medico', 'medico', `Enviando ficha a ${dest.nombre}`, () => h.enviarAMedico(dest, ficha), (m) => ({
    titulo: `Ficha recibida en ${m.destino}`,
    detalle: `Folio ${m.folio}`,
  }))

  const texto = await ejecutar('mensaje', 'mensaje', 'Redactando mensaje para el paciente', () => h.redactarMensajePaciente(paciente, ficha, dest, hora, traslado), () => ({
    titulo: 'Mensaje listo para revisión',
    detalle: 'Lo aprueba el TENS antes de enviarlo.',
  }))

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
