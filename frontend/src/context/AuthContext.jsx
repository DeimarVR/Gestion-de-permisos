import { createContext, useContext, useEffect, useState } from 'react'
import { api, setToken, getToken } from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Al cargar, si hay token guardado, recupera el perfil
  useEffect(() => {
    let active = true
    async function boot() {
      if (!getToken()) {
        setLoading(false)
        return
      }
      try {
        const { user } = await api.me()
        if (active) setUser(user)
      } catch {
        setToken(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    boot()
    return () => {
      active = false
    }
  }, [])

  const login = async (correo, password) => {
    try {
      const { token, user } = await api.login(correo, password)
      setToken(token)
      setUser(user)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err.message }
    }
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  const updateUser = (patch) => setUser((u) => ({ ...u, ...patch }))

  // Solo la directora (admin) aprueba y ve todo
  const esAdmin = user?.rol === 'admin'

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, esAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
