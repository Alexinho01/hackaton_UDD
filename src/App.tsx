import { Route, Routes } from 'react-router-dom'
import { theme } from './theme'
import Inicio from './pantallas/Inicio'
import Atencion from './pantallas/Atencion'
import Derivacion from './pantallas/Derivacion'
import Paciente from './pantallas/Paciente'
import { ProveedorEstado } from './estado/EstadoApp'

export default function App() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: theme.colors.fondo,
        color: theme.colors.texto,
        fontFamily: theme.font.family,
        padding: theme.space.lg,
      }}
    >
      <ProveedorEstado>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/atencion/:pacienteId" element={<Atencion />} />
          <Route path="/derivacion/:id" element={<Derivacion />} />
          <Route path="/paciente/:id" element={<Paciente />} />
        </Routes>
      </ProveedorEstado>
    </div>
  )
}
