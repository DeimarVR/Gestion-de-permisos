import { verifyToken } from '../utils/jwt.js'
import { prisma } from '../lib/prisma.js'
import { AppError } from './errorHandler.js'

// Verifica el JWT del header Authorization: Bearer <token>
export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) throw new AppError('No autenticado. Inicia sesión.', 401, 'UNAUTHENTICATED')

    let payload
    try {
      payload = verifyToken(token)
    } catch {
      throw new AppError('Sesión inválida o expirada.', 401, 'UNAUTHENTICATED')
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user || !user.activo) {
      throw new AppError('Cuenta no disponible.', 401, 'UNAUTHENTICATED')
    }

    req.user = {
      id: user.id,
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol,
      documento: user.documento,
      cargo: user.cargo,
      avatarUrl: user.avatarUrl || null,
    }
    next()
  } catch (err) {
    next(err)
  }
}

// Restringe el acceso a ciertos roles
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError('No autenticado.', 401, 'UNAUTHENTICATED'))
    if (!roles.includes(req.user.rol)) {
      return next(new AppError('No tienes permisos para esta acción.', 403, 'FORBIDDEN'))
    }
    next()
  }
}
