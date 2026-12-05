import { useState, type ReactNode } from 'react'
import type { Derivacion, Ficha, Paciente } from '../types'
import datosPacientes from '../../data/pacientes.json'
import { Contexto, type EstadoApp } from './contexto'

const CLAVE = 'posta-rural/v1'
const pacientes = datosPacientes as Paciente[]

interface Guardado {
  fichas: Record<string, Ficha>
  derivaciones: Record<string, Derivacion>
}

const esRegistro = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function leer(): Guardado & { error: string | null } {
  const vacio = { fichas: {}, derivaciones: {} }
  try {
    const crudo = localStorage.getItem(CLAVE)
    if (crudo === null) return { ...vacio, error: null }
    const datos: unknown = JSON.parse(crudo)
    if (!esRegistro(datos) || !esRegistro(datos.fichas) || !esRegistro(datos.derivaciones)) {
      throw new Error('formato inválido')
    }
    return {
      fichas: datos.fichas as Record<string, Ficha>,
      derivaciones: datos.derivaciones as Record<string, Derivacion>,
      error: null,
    }
  } catch {
    return { ...vacio, error: 'No pudimos leer lo guardado en este equipo' }
  }
}

export function ProveedorEstado({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState(leer)
  const { fichas, derivaciones, error } = estado

  // Escribe en el guardado y no en un efecto: así una lectura corrupta no se pisa
  // con un objeto vacío antes de que el TENS guarde algo.
  const aplicar = (siguiente: Guardado) => {
    let error: string | null = null
    try {
      localStorage.setItem(CLAVE, JSON.stringify(siguiente))
    } catch {
      error = 'No pudimos guardar en este equipo'
    }
    setEstado({ ...siguiente, error })
  }

  const valor: EstadoApp = {
    pacientes,
    fichas,
    derivaciones,
    error,
    guardarFicha(ficha) {
      aplicar({ fichas: { ...fichas, [ficha.pacienteId]: ficha }, derivaciones })
    },
    guardarDerivacion(pacienteId, derivacion) {
      aplicar({ fichas, derivaciones: { ...derivaciones, [pacienteId]: derivacion } })
    },
    obtenerPaciente: (id) => pacientes.find((p) => p.id === id),
    obtenerFicha: (pacienteId) => fichas[pacienteId],
    obtenerDerivacion: (pacienteId) => derivaciones[pacienteId],
  }

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}
