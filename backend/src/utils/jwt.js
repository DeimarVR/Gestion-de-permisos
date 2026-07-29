import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function signToken(payload) {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    issuer: 'sena-permisos',
  })
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret, { issuer: 'sena-permisos' })
}
