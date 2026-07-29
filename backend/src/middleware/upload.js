import multer from 'multer'
import path from 'node:path'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AppError } from './errorHandler.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.resolve(__dirname, '../../uploads')

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
])
const ALLOWED_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg'])
const MAX_SIZE = 5 * 1024 * 1024 // 5 MB
const MAX_FILES = 5

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    // Nombre seguro y aleatorio (evita path traversal y colisiones)
    const ext = path.extname(file.originalname).toLowerCase()
    const name = crypto.randomBytes(16).toString('hex') + ext
    cb(null, name)
  },
})

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase()
  if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
    return cb(new AppError('Formato no permitido. Solo PDF, PNG o JPG.', 415, 'INVALID_FILE_TYPE'))
  }
  cb(null, true)
}

export const uploadPermiso = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE, files: MAX_FILES },
}).array('adjuntos', MAX_FILES)

// --- Subida de foto de perfil (solo imágenes, máx. 2 MB, un archivo) ---
const IMG_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp'])
const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp'])

function imageFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase()
  if (!IMG_MIME.has(file.mimetype) || !IMG_EXT.has(ext)) {
    return cb(new AppError('La foto debe ser PNG, JPG o WEBP.', 415, 'INVALID_FILE_TYPE'))
  }
  cb(null, true)
}

export const uploadAvatar = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
}).single('avatar')

export { UPLOAD_DIR }
