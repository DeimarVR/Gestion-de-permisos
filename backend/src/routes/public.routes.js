import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { TIPOS_PERMISO } from '../config/permisoTipos.js'

const router = Router()

// Limita el endpoint público de verificación (evita abuso/escaneo masivo)
const verifyLimiter = rateLimit({ windowMs: 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false })

// Oculta parcialmente el documento para no exponer datos personales completos
function maskDoc(doc = '') {
  if (doc.length <= 4) return '••••'
  return '••••' + doc.slice(-4)
}

// GET /api/verificar/:codigo — verificación pública de autenticidad (sin login)
router.get(
  '/verificar/:codigo',
  verifyLimiter,
  asyncHandler(async (req, res) => {
    const codigo = String(req.params.codigo).trim().toUpperCase()
    const p = await prisma.permiso.findUnique({
      where: { codigo },
      include: { revisadoPor: { select: { nombre: true } } },
    })

    if (!p) {
      return res.status(404).json({ valido: false, mensaje: 'No existe un permiso con ese código.' })
    }

    // Solo se expone información mínima y no sensible
    res.json({
      valido: true,
      permiso: {
        codigo: p.codigo,
        nombre: p.nombre,
        documento: maskDoc(p.documento),
        tipo: TIPOS_PERMISO[p.tipo]?.label || p.tipo,
        estado: p.estado,
        fechaInicio: p.fechaInicio.toISOString().slice(0, 10),
        fechaFin: p.fechaFin.toISOString().slice(0, 10),
        revisadoPor: p.revisadoPor?.nombre || null,
        emitido: p.createdAt.toISOString().slice(0, 10),
      },
    })
  }),
)

export default router
