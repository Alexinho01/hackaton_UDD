import { createContext, useContext } from 'react'
import type { Atencion, Derivacion, Ficha, Paciente } from '../types'

export const CLAVE_CACHE = 'posta-rural/v2'
export const CLAVE_INSCRITOS = 'posta-rural/inscritos'

export interface EstadoApp {
  pacientes: Paciente[]
  fichas: Record<string, Ficha>
  derivaciones: Record<string, Derivacion>
  cargando: boolean
  error: string | null
  guardarFicha(ficha: Ficha): void
  inscribirPaciente(paciente: Paciente): void
  guardarDerivacion(pacienteId: string, derivacion: Derivacion): void
  obtenerPaciente(id: string): Paciente | undefined
  obtenerFicha(pacienteId: string): Ficha | undefined
  obtenerDerivacion(pacienteId: string): Derivacion | undefined
  obtenerAtenciones(pacienteId: string): Atencion[]
}

export const Contexto = createContext<EstadoApp | null>(null)

export function useEstado(): EstadoApp {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useEstado debe usarse dentro de <ProveedorEstado>')
  return valor
}
