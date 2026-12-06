import type { Derivacion, Ficha } from '../types'

export type EstadoPaciente = 'sin_atender' | 'atendido' | 'derivado'

export const estadoDe = (id: string, fichas: Record<string, Ficha>, derivaciones: Record<string, Derivacion>): EstadoPaciente =>
  derivaciones[id] ? 'derivado' : fichas[id] ? 'atendido' : 'sin_atender'
