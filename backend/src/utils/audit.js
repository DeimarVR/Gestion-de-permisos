import { prisma } from '../lib/prisma.js'

// Registra una acción en la bitácora de auditoría.
// Nunca interrumpe el flujo principal si falla el registro.
export async function logAudit({ actorId, action, entity, entityId, details, req }) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action,
        entity,
        entityId: entityId ? String(entityId) : null,
        details: details ? JSON.stringify(details) : null,
        ip: req?.ip || null,
        userAgent: req?.headers?.['user-agent']?.slice(0, 250) || null,
      },
    })
  } catch (err) {
    console.error('[AUDIT] No se pudo registrar la acción:', err.message)
  }
}
