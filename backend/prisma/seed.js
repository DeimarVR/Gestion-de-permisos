import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const d = (offset) => {
  const x = new Date()
  x.setHours(12, 0, 0, 0)
  x.setDate(x.getDate() + offset)
  return x
}

async function main() {
  console.log('Sembrando datos…')

  const passHash = await bcrypt.hash('Sena.2025*', 12)

  const usuarios = [
    { nombre: 'María Fernanda Ríos', correo: 'admin@sena.edu.co', rol: 'admin', documento: '1032456789', cargo: 'Directora de Centro' },
    { nombre: 'Carlos Andrés Mejía', correo: 'instructor@sena.edu.co', rol: 'instructor', documento: '79855012', cargo: 'Instructor · ADSO' },
    { nombre: 'Diana Marcela Torres', correo: 'diana.torres@sena.edu.co', rol: 'instructor', documento: '52033114', cargo: 'Instructora · Multimedia' },
    { nombre: 'Andrea López Muñoz', correo: 'administrativo@sena.edu.co', rol: 'administrativo', documento: '43567120', cargo: 'Auxiliar Administrativa' },
  ]

  const users = {}
  for (const u of usuarios) {
    const created = await prisma.user.upsert({
      where: { correo: u.correo },
      update: { rol: u.rol, cargo: u.cargo },
      create: { ...u, passwordHash: passHash },
    })
    users[u.correo] = created
  }

  // Elimina cuentas del rol retirado (aprendiz) de versiones anteriores
  await prisma.user.deleteMany({ where: { rol: 'aprendiz' } })

  // Limpia permisos previos para un seed idempotente
  await prisma.permiso.deleteMany({})

  let seq = 100
  const permisos = [
    { correo: 'instructor@sena.edu.co', tipo: 'salud', ini: -14, fin: -13, motivo: 'Cita médica prioritaria en la EPS con remisión a especialista.', estado: 'aprobado', creado: -16 },
    { correo: 'instructor@sena.edu.co', tipo: 'academico', ini: -6, fin: -4, motivo: 'Participación como ponente en congreso nacional de formación técnica.', estado: 'aprobado', creado: -9 },
    { correo: 'administrativo@sena.edu.co', tipo: 'personal', ini: 2, fin: 2, motivo: 'Trámite de documento de identidad en la Registraduría Nacional.', estado: 'pendiente', creado: -1 },
    { correo: 'diana.torres@sena.edu.co', tipo: 'academico', ini: 4, fin: 5, motivo: 'Capacitación institucional en gestión documental (SGC).', estado: 'pendiente', creado: 0 },
    { correo: 'administrativo@sena.edu.co', tipo: 'personal', ini: -3, fin: -1, motivo: 'Asunto personal sin soporte documental adjunto.', estado: 'rechazado', creado: -5 },
    { correo: 'diana.torres@sena.edu.co', tipo: 'calamidad', ini: 7, fin: 8, motivo: 'Calamidad doméstica: acompañamiento a familiar en cirugía programada.', estado: 'pendiente', creado: 1 },
    { correo: 'instructor@sena.edu.co', tipo: 'laboral', ini: -22, fin: -21, motivo: 'Diligencia bancaria para trámite de nómina institucional.', estado: 'aprobado', creado: -24 },
    { correo: 'diana.torres@sena.edu.co', tipo: 'academico', ini: 3, fin: 3, motivo: 'Asistencia a mesa técnica de actualización curricular.', estado: 'pendiente', creado: 0 },
  ]

  const admin = users['admin@sena.edu.co']
  for (const p of permisos) {
    const solicitante = users[p.correo]
    const revisado = p.estado !== 'pendiente'
    await prisma.permiso.create({
      data: {
        codigo: 'SP-' + seq++,
        documento: solicitante.documento,
        nombre: solicitante.nombre,
        tipoUsuario: solicitante.rol,
        tipo: p.tipo,
        fechaInicio: d(p.ini),
        fechaFin: d(p.fin),
        motivo: p.motivo,
        estado: p.estado,
        createdAt: d(p.creado),
        solicitanteId: solicitante.id,
        revisadoPorId: revisado ? admin.id : null,
        revisadoEn: revisado ? d(p.creado + 1) : null,
      },
    })
  }

  console.log(`Listo: ${usuarios.length} usuarios y ${permisos.length} permisos.`)
  console.log('Credenciales demo — contraseña: Sena.2025*')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
