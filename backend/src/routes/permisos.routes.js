import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler, AppError } from '../middleware/errorHandler.js'
import { uploadPermiso } from '../middleware/upload.js'
import { createPermisoSchema, revisarPermisoSchema } from '../validators/schemas.js'
import { logAudit } from '../utils/audit.js'
import { sendMail, permisoEstadoEmail } from '../utils/email.js'
import { TIPOS_PERMISO, diasEntre } from '../config/permisoTipos.js'

const router = Router()
// Solo la directora (admin) ve todas las solicitudes y las aprueba.
// El resto del personal (instructor, administrativo) solo ve las suyas.
const esAprobador = (rol) => rol === 'admin'

function serialize(p) {
  return {
    id: p.id,
    codigo: p.codigo,
    solicitanteId: p.solicitanteId,
    documento: p.documento,
    nombre: p.nombre,
    tipoUsuario: p.tipoUsuario,
    tipo: p.tipo,
    tipoLabel: TIPOS_PERMISO[p.tipo]?.label || p.tipo,
    fechaInicio: p.fechaInicio.toISOString().slice(0, 10),
    fechaFin: p.fechaFin.toISOString().slice(0, 10),
    motivo: p.motivo,
    descripcion: p.motivo,
    estado: p.estado,
    creado: p.createdAt.toISOString().slice(0, 10),
    revisadoEn: p.revisadoEn ? p.revisadoEn.toISOString().slice(0, 10) : null,
    comentarioRevision: p.comentarioRevision || null,
    revisadoPor: p.revisadoPor ? p.revisadoPor.nombre : null,
    adjuntos: (p.adjuntos || []).map((a) => ({
      id: a.id,
      nombre: a.nombre,
      size: a.size,
      mime: a.mime,
      url: `/uploads/${a.nombreArchivo}`,
    })),
  }
}

async function nextCodigo() {
  // Toma el número MÁS ALTO existente (no el más reciente por fecha) para evitar colisiones.
  const permisos = await prisma.permiso.findMany({ select: { codigo: true } })
  let max = 99
  for (const p of permisos) {
    const n = Number((p.codigo || '').match(/\d+/)?.[0])
    if (!Number.isNaN(n) && n > max) max = n
  }
  return 'SP-' + (max + 1)
}

// GET /api/permisos — lista (los gestores ven todo; el resto solo lo suyo)
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const rol = req.user.rol
    const { estado, tipo } = req.query

    const where = {}
    if (estado && ['pendiente', 'aprobado', 'rechazado'].includes(estado)) where.estado = estado

    if (esAprobador(rol)) {
      // Directora (admin): ve todas las solicitudes
      if (tipo && ['instructor', 'administrativo', 'admin'].includes(tipo)) where.tipoUsuario = tipo
    } else {
      // Funcionario (instructor/administrativo): solo sus propias solicitudes
      where.solicitanteId = req.user.id
    }

    const permisos = await prisma.permiso.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { adjuntos: true, revisadoPor: { select: { nombre: true } } },
    })
    res.json({ permisos: permisos.map(serialize) })
  }),
)

// GET /api/permisos/:id — detalle (con control de propiedad)
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const p = await prisma.permiso.findUnique({
      where: { id: req.params.id },
      include: { adjuntos: true, revisadoPor: { select: { nombre: true } } },
    })
    if (!p) throw new AppError('Solicitud no encontrada.', 404, 'NOT_FOUND')
    const propia = p.solicitanteId === req.user.id
    if (!propia && !esAprobador(req.user.rol)) {
      throw new AppError('No tienes acceso a esta solicitud.', 403, 'FORBIDDEN')
    }
    res.json({ permiso: serialize(p) })
  }),
)

// POST /api/permisos — crear (con archivos adjuntos validados)
router.post(
  '/',
  authenticate,
  uploadPermiso,
  validate(createPermisoSchema),
  asyncHandler(async (req, res) => {
    const { documento, nombre, tipo, fechaInicio, fechaFin, motivo } = req.body

    // Regla 0: la fecha de inicio no puede ser anterior a hoy
    const inicio = new Date(fechaInicio)
    inicio.setHours(0, 0, 0, 0)
    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)
    if (inicio < hoy) {
      throw new AppError('La fecha de inicio no puede ser anterior a hoy.', 422, 'REGLA_FECHA_PASADA')
    }

    // Regla 1: máximo de días permitido según el tipo
    const regla = TIPOS_PERMISO[tipo]
    const dias = diasEntre(fechaInicio, fechaFin)
    if (regla && dias > regla.maxDias) {
      throw new AppError(
        `El permiso de tipo "${regla.label}" no puede superar ${regla.maxDias} día(s). Solicitaste ${dias}.`,
        422,
        'REGLA_MAX_DIAS',
      )
    }

    // Regla 2: no solapar con otra solicitud propia vigente (pendiente o aprobada)
    const solapada = await prisma.permiso.findFirst({
      where: {
        solicitanteId: req.user.id,
        estado: { in: ['pendiente', 'aprobado'] },
        fechaInicio: { lte: fechaFin },
        fechaFin: { gte: fechaInicio },
      },
    })
    if (solapada) {
      throw new AppError(
        `Ya tienes una solicitud (${solapada.codigo}) que se cruza con esas fechas.`,
        409,
        'REGLA_SOLAPAMIENTO',
      )
    }

    const codigo = await nextCodigo()

    const permiso = await prisma.permiso.create({
      data: {
        codigo,
        documento,
        nombre,
        tipoUsuario: req.user.rol,
        tipo,
        fechaInicio,
        fechaFin,
        motivo,
        estado: 'pendiente',
        solicitanteId: req.user.id,
        adjuntos: {
          create: (req.files || []).map((f) => ({
            nombre: f.originalname,
            nombreArchivo: f.filename,
            mime: f.mimetype,
            size: f.size,
          })),
        },
      },
      include: { adjuntos: true },
    })

    await logAudit({ actorId: req.user.id, action: 'CREAR_PERMISO', entity: 'Permiso', entityId: permiso.id, details: { codigo }, req })
    res.status(201).json({ permiso: serialize(permiso) })
  }),
)

// PATCH /api/permisos/:id/revisar — aprobar/rechazar (solo la directora/admin)
router.patch(
  '/:id/revisar',
  authenticate,
  requireRole('admin'),
  validate(revisarPermisoSchema),
  asyncHandler(async (req, res) => {
    const { estado, comentario } = req.body

    const existente = await prisma.permiso.findUnique({
      where: { id: req.params.id },
      include: { solicitante: true },
    })
    if (!existente) throw new AppError('Solicitud no encontrada.', 404, 'NOT_FOUND')

    // No puedes revisar tu propia solicitud
    if (existente.solicitanteId === req.user.id) {
      throw new AppError('No puedes revisar tu propia solicitud.', 403, 'FORBIDDEN')
    }

    const permiso = await prisma.permiso.update({
      where: { id: req.params.id },
      data: {
        estado,
        comentarioRevision: comentario || null,
        revisadoPorId: req.user.id,
        revisadoEn: new Date(),
      },
      include: { adjuntos: true, revisadoPor: { select: { nombre: true } } },
    })

    await logAudit({
      actorId: req.user.id,
      action: estado === 'aprobado' ? 'APROBAR_PERMISO' : 'RECHAZAR_PERMISO',
      entity: 'Permiso',
      entityId: permiso.id,
      details: { codigo: permiso.codigo, comentario: comentario || null },
      req,
    })

    // Notificación dentro de la app para el solicitante
    await prisma.notification.create({
      data: {
        usuarioId: existente.solicitanteId,
        titulo: `Solicitud ${permiso.codigo} ${estado === 'aprobado' ? 'aprobada' : 'rechazada'}`,
        mensaje:
          estado === 'aprobado'
            ? `Tu permiso ${permiso.codigo} fue aprobado por ${req.user.nombre}.`
            : `Tu permiso ${permiso.codigo} fue rechazado.${comentario ? ' Motivo: ' + comentario : ''}`,
        tipo: estado === 'aprobado' ? 'success' : 'danger',
        enlace: '/gestion',
      },
    })

    // Notificación por correo al solicitante (no bloquea la respuesta)
    const { subject, html } = permisoEstadoEmail({
      nombre: existente.solicitante.nombre,
      codigo: permiso.codigo,
      estado,
      fechaInicio: permiso.fechaInicio.toISOString().slice(0, 10),
      fechaFin: permiso.fechaFin.toISOString().slice(0, 10),
    })
    sendMail({ to: existente.solicitante.correo, subject, html }).catch(() => {})

    res.json({ permiso: serialize(permiso) })
  }),
)

export default router
