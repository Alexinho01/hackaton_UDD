import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Atencion, Derivacion, Ficha, Paciente } from '../types'
import datosPacientes from '../../data/pacientes.json'
import { CLAVE_CACHE as CLAVE, CLAVE_INSCRITOS, Contexto, type EstadoApp } from './contexto'

const PREFIJO_LOCAL = 'local-'
const ERROR_GUARDAR = 'No pudimos guardar la atención. Revisa la conexión e inténtalo de nuevo.'
const ERROR_CARGAR = 'No pudimos cargar las atenciones. Revisa la conexión e inténtalo de nuevo.'
const pacientesDemo = datosPacientes as Paciente[]

function leerInscritos(): Paciente[] {
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(CLAVE_INSCRITOS) ?? '[]')
    return Array.isArray(datos) ? (datos as Paciente[]) : []
  } catch {
    return []
  }
}

// Solo caché para abrir sin red; la fuente de verdad es la base detrás de /api.
function leerCache(): Atencion[] {
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]')
    return Array.isArray(datos) ? (datos as Atencion[]) : []
  } catch {
    return []
  }
}

// Con señal rural un envío puede caerse una vez; sin reintento la atención quedaba solo en este celular
// y nunca llegaba a la bandeja. Se reintenta ante red caída o error del servidor, no ante un 4xx.
async function pedir<T>(url: string, cuerpo?: unknown): Promise<T> {
  for (let intento = 1; ; intento++) {
    try {
      const resp = await fetch(url, cuerpo === undefined ? undefined : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(15_000),
      })
      if (resp.status < 500 || intento === 3) {
        if (!resp.ok) throw new ErrorDefinitivo(`HTTP ${resp.status}`)
        return (await resp.json()) as T
      }
    } catch (e) {
      if (e instanceof ErrorDefinitivo || intento === 3) throw e
    }
    await new Promise((listo) => setTimeout(listo, 800 * intento))
  }
}

class ErrorDefinitivo extends Error {}

export function ProveedorEstado({ children }: { children: ReactNode }) {
  const [atenciones, setAtenciones] = useState(leerCache)
  const [inscritos, setInscritos] = useState(leerInscritos)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Ids reales de atenciones en vuelo, para que una derivación no salga antes de que exista su atención.
  const pendientes = useRef(new Map<string, Promise<string | undefined>>())

  useEffect(() => {
    const ctl = new AbortController()
    const inicio = new Date().toISOString()
    pedir<Atencion[]>('/api/atenciones')
      .then((remotas) => {
        if (ctl.signal.aborted) return
        // Se conserva lo que aún no subió (id local) y lo guardado mientras esta lista venía en camino.
        const ids = new Set(remotas.map((a) => a.id))
        setAtenciones((previas) => [...previas.filter((a) => !ids.has(a.id) && (a.id.startsWith(PREFIJO_LOCAL) || a.creadaEn >= inicio)), ...remotas])
      })
      .catch(() => !ctl.signal.aborted && setError(ERROR_CARGAR))
      .finally(() => !ctl.signal.aborted && setCargando(false))
    return () => ctl.abort()
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(atenciones))
    } catch {
      // La caché es opcional: sin cuota se sigue con lo que hay en memoria.
    }
  }, [atenciones])

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_INSCRITOS, JSON.stringify(inscritos))
    } catch {
      // Sin cuota el inscrito vive solo en memoria; su copia igual viaja en la ficha.
    }
  }, [inscritos])

  // Inscritos en otro dispositivo llegan como copia dentro de sus fichas.
  const pacientes = [...pacientesDemo, ...inscritos]
  for (const a of atenciones) {
    const copia = a.ficha.paciente
    if (copia && !pacientes.some((p) => p.id === copia.id)) pacientes.push(copia)
  }

  const ultima = (pacienteId: string) => atenciones.find((a) => a.pacienteId === pacienteId)

  const fichas: Record<string, Ficha> = {}
  const derivaciones: Record<string, Derivacion> = {}
  for (const a of atenciones.toReversed()) {
    fichas[a.pacienteId] = a.ficha
    if (a.derivacion) derivaciones[a.pacienteId] = a.derivacion
    else delete derivaciones[a.pacienteId]
  }

  const valor: EstadoApp = {
    pacientes,
    fichas,
    derivaciones,
    cargando,
    error,
    inscribirPaciente(paciente) {
      setInscritos((previos) => [...previos.filter((p) => p.id !== paciente.id), paciente])
    },
    guardarFicha(ficha) {
      const local: Atencion = { id: `${PREFIJO_LOCAL}${crypto.randomUUID()}`, pacienteId: ficha.pacienteId, ficha, creadaEn: new Date().toISOString() }
      setAtenciones((previas) => [local, ...previas])
      setError(null)
      const envio = pedir<Atencion>('/api/atenciones', { ficha })
        .then((remota) => {
          // Se conserva la ficha local: otra referencia reiniciaría pantallas que dependen de ella.
          setAtenciones((previas) => previas.map((a) => (a.id === local.id ? { ...remota, ficha, derivacion: a.derivacion } : a)))
          return remota.id
        })
        .catch(() => {
          setError(ERROR_GUARDAR)
          return undefined
        })
      pendientes.current.set(ficha.pacienteId, envio)
    },
    guardarDerivacion(pacienteId, derivacion) {
      const destino = ultima(pacienteId)
      if (!destino) return
      setAtenciones((previas) => previas.map((a) => (a.id === destino.id ? { ...a, derivacion } : a)))
      setError(null)
      const idReal = destino.id.startsWith(PREFIJO_LOCAL) ? pendientes.current.get(pacienteId) : Promise.resolve(destino.id)
      void (async () => {
        try {
          const atencionId = await idReal
          if (!atencionId) throw new Error('Atención sin guardar')
          await pedir('/api/derivaciones', { atencionId, derivacion })
        } catch {
          setError(ERROR_GUARDAR)
        }
      })()
    },
    obtenerPaciente: (id) => pacientes.find((p) => p.id === id),
    obtenerFicha: (pacienteId) => ultima(pacienteId)?.ficha,
    obtenerDerivacion: (pacienteId) => ultima(pacienteId)?.derivacion,
    obtenerAtenciones: (pacienteId) => atenciones.filter((a) => a.pacienteId === pacienteId),
  }

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}
