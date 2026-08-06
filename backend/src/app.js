import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import compression from 'compression'
import morgan from 'morgan'
import hpp from 'hpp'
import rateLimit from 'express-rate-limit'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.routes.js'
import permisosRoutes from './routes/permisos.routes.js'
import usersRoutes from './routes/users.routes.js'
import statsRoutes from './routes/stats.routes.js'
import auditRoutes from './routes/audit.routes.js'
import notificationsRoutes from './routes/notifications.routes.js'
import publicRoutes from './routes/public.routes.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export function createApp() {
  const app = express()

  // Detrás de un proxy (Render/Vercel) para obtener IP real y cookies seguras
  app.set('trust proxy', 1)
  app.disable('x-powered-by')

  // ---------- Cabeceras de seguridad ----------
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // la API no sirve HTML; el CSP lo aplica el frontend
    }),
  )

  // ---------- CORS restringido a orígenes conocidos ----------
  app.use(
    cors({
      origin: (origin, cb) => {
        // Permite herramientas sin origin (curl, health checks) y los orígenes whitelisteados
        if (!origin || env.corsOrigin.includes(origin)) return cb(null, true)
        return cb(new Error('Origen no permitido por CORS'))
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 86400,
    }),
  )

  // ---------- Limitadores de tamaño de payload ----------
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true, limit: '1mb' }))

  // ---------- Protección contra HTTP Parameter Pollution ----------
  app.use(hpp())

  app.use(compression())
  if (!env.isProd) app.use(morgan('dev'))

  // ---------- Rate limiting global ----------
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 min
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Demasiadas solicitudes. Intenta más tarde.', code: 'RATE_LIMITED' },
  })
  app.use('/api', globalLimiter)

  // ---------- Health check ----------
  app.get('/api/health', (_req, res) =>
    res.json({ status: 'ok', service: 'sena-permisos-api', time: new Date().toISOString() }),
  )

  // ---------- Rutas ----------
  app.use('/api/auth', authRoutes)
  app.use('/api/permisos', permisosRoutes)
  app.use('/api/usuarios', usersRoutes)
  app.use('/api/stats', statsRoutes)
  app.use('/api/auditoria', auditRoutes)
  app.use('/api/notificaciones', notificationsRoutes)
  app.use('/api', publicRoutes)

  // Sirve los archivos subidos. Nota: son públicos por URL (con nombre aleatorio
  // de 32 hex como ofuscación). Para datos sensibles en producción, migrar a
  // almacenamiento en la nube con URLs firmadas (Cloudinary/S3).
  app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')))

  // ---------- 404 + manejador de errores ----------
  app.use(notFound)
  app.use(errorHandler)

  return app
}
