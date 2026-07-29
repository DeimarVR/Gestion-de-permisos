import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { prisma } from '../lib/prisma.js'
import { signToken } from '../utils/jwt.js'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/auth.js'
import { asyncHandler, AppError } from '../middleware/errorHandler.js'
import { loginSchema, registerSchema, changePasswordSchema, updateProfileSchema } from '../validators/schemas.js'
import { uploadAvatar } from '../middleware/upload.js'
import { logAudit } from '../utils/audit.js'

const router = Router()

// Limitador estricto anti fuerza bruta en el login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos de inicio de sesión. Espera unos minutos.', code: 'RATE_LIMITED' },
})

function publicUser(u) {
  return {
    id: u.id,
    nombre: u.nombre,
    correo: u.correo,
    rol: u.rol,
    documento: u.documento,
    cargo: u.cargo,
    avatarUrl: u.avatarUrl || null,
  }
}

// POST /api/auth/login  — acepta correo o número de documento
router.post(
  '/login',
  loginLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { correo, password } = req.body
    const ident = correo.toLowerCase()

    const user = await prisma.user.findFirst({
      where: { OR: [{ correo: ident }, { documento: correo.trim() }] },
    })

    // Comparación siempre contra un hash (evita ataques de temporización)
    const hash = user?.passwordHash || '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinva'
    const ok = await bcrypt.compare(password, hash)

    if (!user || !ok || !user.activo) {
      throw new AppError('Credenciales incorrectas.', 401, 'INVALID_CREDENTIALS')
    }

    const token = signToken({ sub: user.id, rol: user.rol })
    await logAudit({ actorId: user.id, action: 'LOGIN', entity: 'User', entityId: user.id, req })

    res.json({ token, user: publicUser(user) })
  }),
)

// Nota: el registro público fue retirado. Las cuentas del personal las crea
// la directora (admin) desde el panel de Usuarios.

// GET /api/auth/me — perfil del usuario autenticado
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user })
  }),
)

// PATCH /api/auth/perfil — editar nombre / cargo del propio usuario
router.patch(
  '/perfil',
  authenticate,
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { nombre: req.body.nombre },
    })
    await logAudit({ actorId: user.id, action: 'ACTUALIZAR_PERFIL', entity: 'User', entityId: user.id, req })
    res.json({ user: publicUser(user) })
  }),
)

// POST /api/auth/avatar — subir foto de perfil
router.post(
  '/avatar',
  authenticate,
  uploadAvatar,
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('No se recibió ninguna imagen.', 400, 'NO_FILE')
    const avatarUrl = `/uploads/${req.file.filename}`
    const user = await prisma.user.update({ where: { id: req.user.id }, data: { avatarUrl } })
    await logAudit({ actorId: user.id, action: 'ACTUALIZAR_AVATAR', entity: 'User', entityId: user.id, req })
    res.json({ user: publicUser(user) })
  }),
)

// PATCH /api/auth/password — cambiar la propia contraseña
router.patch(
  '/password',
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const { actual, nueva } = req.body
    const user = await prisma.user.findUnique({ where: { id: req.user.id } })
    const ok = await bcrypt.compare(actual, user.passwordHash)
    if (!ok) throw new AppError('La contraseña actual no es correcta.', 400, 'WRONG_PASSWORD')

    const passwordHash = await bcrypt.hash(nueva, 12)
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } })
    await logAudit({ actorId: user.id, action: 'CAMBIAR_PASSWORD', entity: 'User', entityId: user.id, req })
    res.json({ ok: true })
  }),
)

export default router
