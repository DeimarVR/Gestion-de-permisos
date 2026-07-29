// ============================================================
// Datos semilla — usuarios de demostración y solicitudes iniciales
// ============================================================

export const USERS = [
  {
    id: 'u-admin',
    nombre: 'María Fernanda Ríos',
    correo: 'admin@sena.edu.co',
    password: 'sena123',
    rol: 'administrativo',
    documento: '1032456789',
    cargo: 'Coordinadora Académica',
  },
  {
    id: 'u-instr',
    nombre: 'Carlos Andrés Mejía',
    correo: 'instructor@sena.edu.co',
    password: 'sena123',
    rol: 'instructor',
    documento: '79855012',
    cargo: 'Instructor · ADSO',
  },
  {
    id: 'u-aprendiz',
    nombre: 'Laura Valentina Gómez',
    correo: 'aprendiz@sena.edu.co',
    password: 'sena123',
    rol: 'aprendiz',
    documento: '1005432187',
    cargo: 'Aprendiz · Ficha 2789456',
  },
]

const hoy = new Date()
const d = (offset) => {
  const x = new Date(hoy)
  x.setDate(x.getDate() + offset)
  return x.toISOString().slice(0, 10)
}

let seq = 100

export const SEED_PERMISOS = [
  {
    id: 'SP-' + seq++,
    documento: '1005432187',
    nombre: 'Laura Valentina Gómez',
    tipoUsuario: 'aprendiz',
    fechaInicio: d(-14),
    fechaFin: d(-13),
    motivo: 'Cita médica prioritaria en la EPS con remisión a especialista.',
    descripcion: 'Cita médica prioritaria en la EPS con remisión a especialista.',
    estado: 'aprobado',
    creado: d(-16),
    adjuntos: [{ nombre: 'orden_medica.pdf', size: 184320 }],
  },
  {
    id: 'SP-' + seq++,
    documento: '79855012',
    nombre: 'Carlos Andrés Mejía',
    tipoUsuario: 'instructor',
    fechaInicio: d(-6),
    fechaFin: d(-4),
    motivo: 'Participación como ponente en congreso nacional de formación técnica.',
    descripcion: 'Participación como ponente en congreso nacional de formación técnica.',
    estado: 'aprobado',
    creado: d(-9),
    adjuntos: [{ nombre: 'invitacion_congreso.pdf', size: 240128 }],
  },
  {
    id: 'SP-' + seq++,
    documento: '1005432187',
    nombre: 'Laura Valentina Gómez',
    tipoUsuario: 'aprendiz',
    fechaInicio: d(2),
    fechaFin: d(2),
    motivo: 'Trámite de documento de identidad en la Registraduría.',
    descripcion: 'Trámite de documento de identidad en la Registraduría.',
    estado: 'pendiente',
    creado: d(-1),
    adjuntos: [],
  },
  {
    id: 'SP-' + seq++,
    documento: '1032456789',
    nombre: 'María Fernanda Ríos',
    tipoUsuario: 'administrativo',
    fechaInicio: d(4),
    fechaFin: d(5),
    motivo: 'Capacitación institucional en gestión documental (SGC).',
    descripcion: 'Capacitación institucional en gestión documental (SGC).',
    estado: 'pendiente',
    creado: d(0),
    adjuntos: [{ nombre: 'agenda_capacitacion.pdf', size: 152400 }],
  },
  {
    id: 'SP-' + seq++,
    documento: '1088990011',
    nombre: 'Julián Esteban Rojas',
    tipoUsuario: 'aprendiz',
    fechaInicio: d(-3),
    fechaFin: d(-1),
    motivo: 'Asunto personal sin soporte documental adjunto.',
    descripcion: 'Asunto personal sin soporte documental adjunto.',
    estado: 'rechazado',
    creado: d(-5),
    adjuntos: [],
  },
  {
    id: 'SP-' + seq++,
    documento: '52033114',
    nombre: 'Diana Marcela Torres',
    tipoUsuario: 'instructor',
    fechaInicio: d(7),
    fechaFin: d(8),
    motivo: 'Calamidad doméstica: acompañamiento a familiar en cirugía programada.',
    descripcion: 'Calamidad doméstica: acompañamiento a familiar en cirugía programada.',
    estado: 'pendiente',
    creado: d(1),
    adjuntos: [{ nombre: 'soporte_calamidad.jpg', size: 512000 }],
  },
  {
    id: 'SP-' + seq++,
    documento: '1005432187',
    nombre: 'Laura Valentina Gómez',
    tipoUsuario: 'aprendiz',
    fechaInicio: d(-22),
    fechaFin: d(-21),
    motivo: 'Diligencia bancaria para apertura de cuenta de nómina de la etapa productiva.',
    descripcion: 'Diligencia bancaria para apertura de cuenta de nómina de la etapa productiva.',
    estado: 'aprobado',
    creado: d(-24),
    adjuntos: [],
  },
  {
    id: 'SP-' + seq++,
    documento: '1099876543',
    nombre: 'Andrés Felipe Castaño',
    tipoUsuario: 'aprendiz',
    fechaInicio: d(3),
    fechaFin: d(3),
    motivo: 'Presentación de examen de admisión a la universidad.',
    descripcion: 'Presentación de examen de admisión a la universidad.',
    estado: 'pendiente',
    creado: d(0),
    adjuntos: [{ nombre: 'citacion_examen.pdf', size: 98304 }],
  },
]

export const NEXT_SEQ = seq
