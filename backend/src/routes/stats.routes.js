import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const router = Router()

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

// GET /api/stats — la directora (admin) ve todo; el resto solo lo suyo
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const baseWhere = req.user.rol === 'admin' ? {} : { solicitanteId: req.user.id }

    const permisos = await prisma.permiso.findMany({
      where: baseWhere,
      select: { estado: true, createdAt: true, tipoUsuario: true, tipo: true, revisadoEn: true },
    })

    const totales = {
      total: permisos.length,
      aprobado: permisos.filter((p) => p.estado === 'aprobado').length,
      pendiente: permisos.filter((p) => p.estado === 'pendiente').length,
      rechazado: permisos.filter((p) => p.estado === 'rechazado').length,
    }

    // KPI: tasa de aprobación (sobre las ya resueltas)
    const resueltas = totales.aprobado + totales.rechazado
    const tasaAprobacion = resueltas ? Math.round((totales.aprobado / resueltas) * 100) : 0

    // KPI: tiempo promedio de respuesta (días entre creación y revisión)
    const tiempos = permisos
      .filter((p) => p.revisadoEn)
      .map((p) => (new Date(p.revisadoEn) - new Date(p.createdAt)) / (1000 * 60 * 60 * 24))
    const tiempoRespuesta = tiempos.length
      ? Math.round((tiempos.reduce((a, b) => a + b, 0) / tiempos.length) * 10) / 10
      : 0

    // Serie mensual por estado
    const porMesMap = new Map()
    for (const p of permisos) {
      const m = MESES[new Date(p.createdAt).getMonth()]
      if (!porMesMap.has(m)) porMesMap.set(m, { mes: m, aprobado: 0, pendiente: 0, rechazado: 0 })
      porMesMap.get(m)[p.estado] += 1
    }
    const porMes = Array.from(porMesMap.values()).sort(
      (a, b) => MESES.indexOf(a.mes) - MESES.indexOf(b.mes),
    )

    // Distribución por tipo de usuario
    const porTipoMap = new Map()
    for (const p of permisos) {
      porTipoMap.set(p.tipoUsuario, (porTipoMap.get(p.tipoUsuario) || 0) + 1)
    }
    const porTipo = Array.from(porTipoMap.entries()).map(([tipo, valor]) => ({ tipo, valor }))

    // Distribución por tipo de permiso
    const porTipoPermisoMap = new Map()
    for (const p of permisos) {
      porTipoPermisoMap.set(p.tipo, (porTipoPermisoMap.get(p.tipo) || 0) + 1)
    }
    const porTipoPermiso = Array.from(porTipoPermisoMap.entries()).map(([tipo, valor]) => ({ tipo, valor }))

    res.json({
      totales,
      kpis: { tasaAprobacion, tiempoRespuesta, resueltas },
      porMes,
      porTipo,
      porTipoPermiso,
    })
  }),
)

export default router
