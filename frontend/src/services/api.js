// Cliente HTTP central para consumir la API del backend.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')
const TOKEN_KEY = 'sena_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

async function request(path, { method = 'GET', body, isForm = false, auth = true } = {}) {
  const headers = {}
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`

  let payload
  if (body instanceof FormData) {
    payload = body // el navegador fija el Content-Type con boundary
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Verifica tu conexión.', 0, 'NETWORK')
  }

  const text = await res.text()
  const data = text ? JSON.parse(text) : {}

  if (!res.ok) {
    if (res.status === 401 && getToken()) {
      setToken(null)
    }
    throw new ApiError(data.error || 'Error en la solicitud', res.status, data.code, data.details)
  }
  return data
}

export const api = {
  base: BASE,
  // Auth
  login: (correo, password) => request('/api/auth/login', { method: 'POST', body: { correo, password }, auth: false }),
  me: () => request('/api/auth/me'),
  updatePerfil: (data) => request('/api/auth/perfil', { method: 'PATCH', body: data }),
  uploadAvatar: (file) => {
    const fd = new FormData()
    fd.append('avatar', file)
    return request('/api/auth/avatar', { method: 'POST', body: fd, isForm: true })
  },
  changePassword: (actual, nueva) =>
    request('/api/auth/password', { method: 'PATCH', body: { actual, nueva } }),

  // Permisos
  listPermisos: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()
    return request(`/api/permisos${q ? `?${q}` : ''}`)
  },
  crearPermiso: (formData) => request('/api/permisos', { method: 'POST', body: formData, isForm: true }),
  revisarPermiso: (id, estado, comentario) =>
    request(`/api/permisos/${id}/revisar`, { method: 'PATCH', body: { estado, comentario } }),

  // Stats
  stats: () => request('/api/stats'),

  // Usuarios (admin)
  listUsuarios: () => request('/api/usuarios'),
  crearUsuario: (data) => request('/api/usuarios', { method: 'POST', body: data }),
  actualizarUsuario: (id, data) => request(`/api/usuarios/${id}`, { method: 'PATCH', body: data }),

  // Auditoría (admin)
  auditoria: () => request('/api/auditoria'),

  // Notificaciones
  notificaciones: () => request('/api/notificaciones'),
  leerNotificaciones: () => request('/api/notificaciones/leer', { method: 'PATCH' }),

  // Verificación pública (sin token)
  verificar: (codigo) => request(`/api/verificar/${encodeURIComponent(codigo)}`, { auth: false }),
}
