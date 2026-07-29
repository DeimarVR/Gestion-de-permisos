import { ZodError } from 'zod'

// Error operacional controlado
export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST') {
    super(message)
    this.statusCode = statusCode
    this.code = code
  }
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Recurso no encontrado', code: 'NOT_FOUND' })
}

// Manejador central de errores — nunca filtra detalles internos en producción
export function errorHandler(err, req, res, _next) {
  // Errores de validación de Zod
  if (err instanceof ZodError) {
    return res.status(422).json({
      error: 'Datos inválidos',
      code: 'VALIDATION_ERROR',
      details: err.errors.map((e) => ({ campo: e.path.join('.'), mensaje: e.message })),
    })
  }

  // Errores conocidos de Prisma (ej. unique constraint)
  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'El registro ya existe (dato duplicado).',
      code: 'DUPLICATE',
    })
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Registro no encontrado.', code: 'NOT_FOUND' })
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, code: err.code })
  }

  // Rechazo de origen por CORS
  if (err.message === 'Origen no permitido por CORS') {
    return res.status(403).json({ error: 'Origen no permitido.', code: 'CORS_FORBIDDEN' })
  }

  // Error de límite de tamaño de archivo (multer)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'El archivo supera el tamaño permitido.', code: 'FILE_TOO_LARGE' })
  }

  // Error no controlado — log interno, respuesta genérica
  console.error('[ERROR]', err)
  res.status(500).json({
    error: 'Ocurrió un error interno. Intenta de nuevo más tarde.',
    code: 'INTERNAL_ERROR',
  })
}

// Envuelve controladores async para capturar errores sin try/catch repetidos
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)
