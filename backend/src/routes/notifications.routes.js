import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const router = Router()

// GET /api/notificaciones — notificaciones del usuario autenticado
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const notificaciones = await prisma.notification.findMany({
      where: { usuarioId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    })
    const noLeidas = notificaciones.filter((n) => !n.leida).length
    res.json({ notificaciones, noLeidas })
  }),
)

// PATCH /api/notificaciones/leer — marca todas como leídas
router.patch(
  '/leer',
  authenticate,
  asyncHandler(async (req, res) => {
    await prisma.notification.updateMany({
      where: { usuarioId: req.user.id, leida: false },
      data: { leida: true },
    })
    res.json({ ok: true })
  }),
)

export default router
