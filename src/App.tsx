import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { theme } from './theme'
import Inicio from './pantallas/Inicio'
import Atencion from './pantallas/Atencion'
import Derivacion from './pantallas/Derivacion'
import Paciente from './pantallas/Paciente'
import Bandeja from './pantallas/Bandeja'
import { ProveedorEstado } from './estado/EstadoApp'

// Sin esto se llega a la pantalla siguiente con el scroll de la anterior: al aprobar
// el mensaje desde el final de Derivación, la vista del paciente aparecía en blanco.
function SubirAlCambiarDeRuta() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: theme.colors.fondo,
        color: theme.colors.texto,
        fontFamily: theme.font.family,
        padding: `max(${theme.space.lg}, env(safe-area-inset-top)) max(${theme.space.md}, env(safe-area-inset-right)) max(${theme.space.lg}, env(safe-area-inset-bottom)) max(${theme.space.md}, env(safe-area-inset-left))`,
      }}
    >
      <ProveedorEstado>
        <SubirAlCambiarDeRuta />
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/atencion/:pacienteId" element={<Atencion />} />
          <Route path="/derivacion/:id" element={<Derivacion />} />
          <Route path="/paciente/:id" element={<Paciente />} />
          <Route path="/bandeja" element={<Bandeja />} />
        </Routes>
      </ProveedorEstado>
    </div>
  )
}
