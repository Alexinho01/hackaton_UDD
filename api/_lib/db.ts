import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Atencion, Derivacion, Ficha } from '../../src/types.js'

const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2 }

interface Almacen {
  crearAtencion(ficha: Ficha): Promise<Atencion>
  listarAtenciones(pacienteId?: string): Promise<Atencion[]>
  crearDerivacion(atencionId: string, derivacion: Derivacion): Promise<void>
  listarDerivaciones(): Promise<Derivacion[]>
  reiniciar(): Promise<void>
}

const porPrioridad = (a: Derivacion, b: Derivacion) =>
  ORDEN_PRIORIDAD[a.ficha.sugerencia.prioridad] - ORDEN_PRIORIDAD[b.ficha.sugerencia.prioridad]

function enMemoria(): Almacen {
  const atenciones: Atencion[] = []
  const derivaciones: { atencionId: string; derivacion: Derivacion; creadaEn: string }[] = []
  return {
    async crearAtencion(ficha) {
      const atencion: Atencion = { id: crypto.randomUUID(), pacienteId: ficha.pacienteId, ficha, creadaEn: new Date().toISOString() }
      atenciones.push(atencion)
      return atencion
    },
    async listarAtenciones(pacienteId) {
      return atenciones
        .filter((a) => !pacienteId || a.pacienteId === pacienteId)
        .map((a) => ({ ...a, derivacion: derivaciones.findLast((d) => d.atencionId === a.id)?.derivacion }))
        .reverse()
    },
    async crearDerivacion(atencionId, derivacion) {
      if (!atenciones.some((a) => a.id === atencionId)) throw new Error('Atención no encontrada')
      const previa = derivaciones.findIndex((d) => d.derivacion.id === derivacion.id)
      if (previa >= 0) derivaciones.splice(previa, 1)
      derivaciones.push({ atencionId, derivacion, creadaEn: new Date().toISOString() })
    },
    async listarDerivaciones() {
      return derivaciones
        .toSorted((a, b) => b.creadaEn.localeCompare(a.creadaEn))
        .map((d) => d.derivacion)
        .sort(porPrioridad)
    },
    async reiniciar() {
      atenciones.length = 0
      derivaciones.length = 0
    },
  }
}

interface FilaAtencion {
  id: string
  paciente_id: string
  ficha: Ficha
  creada_en: string
  derivaciones: { derivacion: Derivacion; creada_en: string }[]
}

function enSupabase(cliente: SupabaseClient): Almacen {
  const ok = <T>({ data, error }: { data: T | null; error: { message: string } | null }): T => {
    if (error || data === null) throw new Error(error?.message ?? 'Sin respuesta de la base')
    return data
  }
  return {
    async crearAtencion(ficha) {
      const fila = ok<Omit<FilaAtencion, 'derivaciones'>>(await cliente.from('atenciones').insert({ paciente_id: ficha.pacienteId, ficha }).select().single())
      return { id: fila.id, pacienteId: fila.paciente_id, ficha: fila.ficha, creadaEn: fila.creada_en }
    },
    async listarAtenciones(pacienteId) {
      let consulta = cliente.from('atenciones').select('*, derivaciones(derivacion, creada_en)').order('creada_en', { ascending: false })
      if (pacienteId) consulta = consulta.eq('paciente_id', pacienteId)
      return ok<FilaAtencion[]>(await consulta).map((f) => ({
        id: f.id,
        pacienteId: f.paciente_id,
        ficha: f.ficha,
        creadaEn: f.creada_en,
        derivacion: f.derivaciones.toSorted((a, b) => b.creada_en.localeCompare(a.creada_en))[0]?.derivacion,
      }))
    },
    async crearDerivacion(atencionId, derivacion) {
      const { error } = await cliente.from('derivaciones').upsert({
        id: derivacion.id,
        atencion_id: atencionId,
        paciente_id: derivacion.ficha.pacienteId,
        prioridad: derivacion.ficha.sugerencia.prioridad,
        derivacion,
      })
      if (error) throw new Error(error.message)
    },
    async listarDerivaciones() {
      const filas = ok<{ derivacion: Derivacion }[]>(await cliente.from('derivaciones').select('derivacion').order('creada_en', { ascending: false }))
      return filas.map((f) => f.derivacion).sort(porPrioridad)
    },
    async reiniciar() {
      // Supabase exige un filtro en delete; "id no es nulo" abarca todas las filas.
      for (const tabla of ['derivaciones', 'atenciones']) {
        const { error } = await cliente.from(tabla).delete().not('id', 'is', null)
        if (error) throw new Error(error.message)
      }
    },
  }
}

let almacen: Almacen | undefined

// Se resuelve en la primera llamada, no al importar, para que el dev server ya haya cargado .env.
function obtener(): Almacen {
  if (almacen) return almacen
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
    almacen = enSupabase(createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }))
  } else {
    console.warn('Supabase sin configurar: las atenciones se guardan en memoria y se pierden al reiniciar.')
    almacen = enMemoria()
  }
  return almacen
}

export const crearAtencion = (ficha: Ficha) => obtener().crearAtencion(ficha)
export const listarAtenciones = (pacienteId?: string) => obtener().listarAtenciones(pacienteId)
export const crearDerivacion = (atencionId: string, derivacion: Derivacion) => obtener().crearDerivacion(atencionId, derivacion)
export const listarDerivaciones = () => obtener().listarDerivaciones()
export const reiniciar = () => obtener().reiniciar()
