import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { theme } from './theme'
import Hoy from './pantallas/Hoy'
import Inicio from './pantallas/Inicio'
import Ayuda from './pantallas/Ayuda'
import Atencion from './pantallas/Atencion'
import Derivacion from './pantallas/Derivacion'
import Paciente from './pantallas/Paciente'
import Listo from './pantallas/Listo'
import Bandeja from './pantallas/Bandeja'
import Inscribir from './pantallas/Inscribir'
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
        maxWidth: theme.anchoMax,
        margin: '0 auto',
        minHeight: '100dvh',
        background: theme.colors.fondo,
        color: theme.colors.texto,
        fontFamily: theme.font.family,
        fontSize: theme.font.size.body,
        lineHeight: theme.font.lineHeight,
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <ProveedorEstado>
        <SubirAlCambiarDeRuta />
        <Routes>
          <Route path="/" element={<Hoy />} />
          <Route path="/pacientes" element={<Inicio />} />
          <Route path="/ayuda" element={<Ayuda />} />
          <Route path="/atencion/:pacienteId" element={<Atencion />} />
          <Route path="/derivacion/:id" element={<Derivacion />} />
          <Route path="/listo/:id" element={<Listo />} />
          <Route path="/paciente/:id" element={<Paciente />} />
          <Route path="/bandeja" element={<Bandeja />} />
          <Route path="/inscribir" element={<Inscribir />} />
        </Routes>
      </ProveedorEstado>
    </div>
  )
}
