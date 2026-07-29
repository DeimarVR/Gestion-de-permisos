import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Login from './pages/Login.jsx'
import Verificar from './pages/Verificar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import NuevaSolicitud from './pages/NuevaSolicitud.jsx'
import Gestion from './pages/Gestion.jsx'
import Usuarios from './pages/Usuarios.jsx'
import Auditoria from './pages/Auditoria.jsx'
import Reportes from './pages/Reportes.jsx'
import Cuenta from './pages/Cuenta.jsx'
import Calendario from './pages/Calendario.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/verificar/:codigo" element={<Verificar />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/nueva-solicitud" element={<NuevaSolicitud />} />
        <Route path="/gestion" element={<Gestion />} />
        <Route path="/calendario" element={<Calendario />} />
        <Route path="/cuenta" element={<Cuenta />} />
        <Route
          path="/reportes"
          element={
            <ProtectedRoute roles={['admin']}>
              <Reportes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/usuarios"
          element={
            <ProtectedRoute roles={['admin']}>
              <Usuarios />
            </ProtectedRoute>
          }
        />
        <Route
          path="/auditoria"
          element={
            <ProtectedRoute roles={['admin']}>
              <Auditoria />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
