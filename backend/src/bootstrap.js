import bcrypt from 'bcryptjs'
import { prisma } from './lib/prisma.js'

// Cuentas iniciales del personal (se crean solo si la base está vacía).
const DEMO_USERS = [
  { nombre: 'María Fernanda Ríos', correo: 'admin@sena.edu.co', rol: 'admin', documento: '1032456789', cargo: 'Directora de Centro' },
  { nombre: 'Carlos Andrés Mejía', correo: 'instructor@sena.edu.co', rol: 'instructor', documento: '79855012', cargo: 'Instructor · ADSO' },
  { nombre: 'Diana Marcela Torres', correo: 'diana.torres@sena.edu.co', rol: 'instructor', documento: '52033114', cargo: 'Instructora · Multimedia' },
  { nombre: 'Andrea López Muñoz', correo: 'administrativo@sena.edu.co', rol: 'administrativo', documento: '43567120', cargo: 'Auxiliar Administrativa' },
]

// Garantiza que exista al menos la cuenta de la directora en producción,
// para poder iniciar sesión sin ejecutar el seed manualmente.
export async function bootstrap() {
  try {
    const count = await prisma.user.count()
    if (count > 0) return
    const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'Sena.2025*', 12)
    for (const u of DEMO_USERS) {
      await prisma.user.create({ data: { ...u, passwordHash } })
    }
    console.log(`Bootstrap: ${DEMO_USERS.length} cuentas iniciales creadas.`)
  } catch (err) {
    console.error('[BOOTSTRAP] No se pudieron crear las cuentas iniciales:', err.message)
  }
}
