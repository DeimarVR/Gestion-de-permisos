import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const router = Router()

// GET /api/auditoria — historial de acciones (solo admin)
router.get(
  '/',
  authenticate,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 100, 300)
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { actor: { select: { nombre: true, rol: true } } },
    })
    res.json({
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        entity: l.entity,
        entityId: l.entityId,
        details: l.details ? JSON.parse(l.details) : null,
        ip: l.ip,
        actor: l.actor ? l.actor.nombre : 'Sistema',
        rol: l.actor ? l.actor.rol : null,
        fecha: l.createdAt.toISOString(),
      })),
    })
  }),
)

export default router
