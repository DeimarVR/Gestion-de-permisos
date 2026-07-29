import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api.js'
import { useAuth } from './AuthContext.jsx'

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [permisos, setPermisos] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const { permisos } = await api.listPermisos()
      setPermisos(permisos)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (user) cargar()
    else setPermisos([])
  }, [user, cargar])

  const crearPermiso = async (formData) => {
    const { permiso } = await api.crearPermiso(formData)
    setPermisos((prev) => [permiso, ...prev])
    return permiso
  }

  const revisarPermiso = async (id, estado, comentario) => {
    const { permiso } = await api.revisarPermiso(id, estado, comentario)
    setPermisos((prev) => prev.map((p) => (p.id === id ? permiso : p)))
    return permiso
  }

  const stats = useMemo(() => {
    const total = permisos.length
    return {
      total,
      aprobado: permisos.filter((p) => p.estado === 'aprobado').length,
      pendiente: permisos.filter((p) => p.estado === 'pendiente').length,
      rechazado: permisos.filter((p) => p.estado === 'rechazado').length,
    }
  }, [permisos])

  return (
    <DataContext.Provider
      value={{ permisos, loading, error, cargar, crearPermiso, revisarPermiso, stats }}
    >
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  return useContext(DataContext)
}
