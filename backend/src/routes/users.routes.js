import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, AppError } from '../middleware/errorHandler.js'
import { registerSchema, updateUserSchema } from '../validators/schemas.js'
import { logAudit } from '../utils/audit.js'

const router = Router()

function publicUser(u) {
  return {
    id: u.id,
    nombre: u.nombre,
    correo: u.correo,
    rol: u.rol,
    documento: u.documento,
    cargo: u.cargo,
    activo: u.activo,
    createdAt: u.createdAt,
    _count: u._count,
  }
}

// Todas las rutas de usuarios son solo para administradores
router.use(authenticate, requireRole('admin'))

// GET /api/usuarios
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { permisos: true } } },
    })
    res.json({ usuarios: users.map(publicUser) })
  }),
)

// POST /api/usuarios — crear usuario con cualquier rol
router.post(
  '/',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { nombre, correo, documento, password, rol, cargo } = req.body
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: { nombre, correo, documento, passwordHash, rol: rol || 'instructor', cargo: cargo || null },
    })
    await logAudit({ actorId: req.user.id, action: 'CREAR_USUARIO', entity: 'User', entityId: user.id, details: { correo, rol: user.rol }, req })
    res.status(201).json({ usuario: publicUser(user) })
  }),
)

// PATCH /api/usuarios/:id — actualizar rol / estado / datos
router.patch(
  '/:id',
  validate(updateUserSchema),
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id && req.body.activo === false) {
      throw new AppError('No puedes desactivar tu propia cuenta.', 400, 'SELF_DEACTIVATE')
    }
    // Evita que la directora se cambie el rol a sí misma y deje el sistema sin administrador
    if (req.params.id === req.user.id && req.body.rol && req.body.rol !== req.user.rol) {
      throw new AppError('No puedes cambiar tu propio rol.', 400, 'SELF_ROLE_CHANGE')
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: req.body,
      include: { _count: { select: { permisos: true } } },
    })
    await logAudit({ actorId: req.user.id, action: 'ACTUALIZAR_USUARIO', entity: 'User', entityId: user.id, details: req.body, req })
    res.json({ usuario: publicUser(user) })
  }),
)

export default router
