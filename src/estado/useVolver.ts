import { useLocation, useNavigate } from 'react-router-dom'

// `navigate('/')` agregaría una entrada: el atrás nativo volvería a la pantalla que se dejó.
// Sin historial propio (recarga o enlace directo) no hay a dónde retroceder, así que se reemplaza.
export function useVolver(fallback: string) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return () => (key !== 'default' ? navigate(-1) : navigate(fallback, { replace: true }))
}
