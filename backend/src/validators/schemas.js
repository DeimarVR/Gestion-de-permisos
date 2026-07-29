import { z } from 'zod'

export const loginSchema = z.object({
  body: z.object({
    correo: z.string().trim().min(3, 'Ingresa tu correo o documento').max(120),
    password: z.string().min(1, 'Ingresa la contraseña').max(128),
  }),
})

const strongPassword = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .max(128)
  .regex(/[a-z]/, 'Debe incluir una minúscula')
  .regex(/[A-Z]/, 'Debe incluir una mayúscula')
  .regex(/\d/, 'Debe incluir un número')

export const registerSchema = z.object({
  body: z.object({
    nombre: z.string().trim().min(3, 'Nombre demasiado corto').max(120),
    correo: z.string().trim().toLowerCase().email('Correo inválido').max(120),
    documento: z.string().trim().regex(/^\d{6,12}$/, 'Documento inválido (6 a 12 dígitos)'),
    password: strongPassword,
    rol: z.enum(['instructor', 'administrativo', 'admin']).optional(),
    cargo: z.string().trim().max(120).optional(),
  }),
})

export const createPermisoSchema = z.object({
  body: z.object({
    documento: z.string().trim().regex(/^\d{6,12}$/, 'Documento inválido (6 a 12 dígitos)'),
    nombre: z.string().trim().min(3, 'Nombre requerido').max(120),
    tipo: z.enum(['salud', 'calamidad', 'academico', 'laboral', 'personal'], {
      errorMap: () => ({ message: 'Tipo de permiso inválido' }),
    }),
    fechaInicio: z.coerce.date({ errorMap: () => ({ message: 'Fecha de inicio inválida' }) }),
    fechaFin: z.coerce.date({ errorMap: () => ({ message: 'Fecha final inválida' }) }),
    motivo: z.string().trim().min(15, 'Describe el motivo (mín. 15 caracteres)').max(1000),
  }).refine((d) => d.fechaFin >= d.fechaInicio, {
    message: 'La fecha final no puede ser anterior a la de inicio',
    path: ['fechaFin'],
  }),
})

export const changePasswordSchema = z.object({
  body: z.object({
    actual: z.string().min(1, 'Ingresa tu contraseña actual').max(128),
    nueva: strongPassword,
  }),
})

// El perfil propio solo permite cambiar el nombre.
// La ficha/cargo y el rol los asigna la administración (endpoints de /usuarios).
export const updateProfileSchema = z.object({
  body: z.object({
    nombre: z.string().trim().min(3, 'Nombre demasiado corto').max(120),
  }),
})

export const revisarPermisoSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    estado: z.enum(['aprobado', 'rechazado'], { errorMap: () => ({ message: 'Estado inválido' }) }),
    comentario: z.string().trim().max(500).optional(),
  }),
})

export const updateUserSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    nombre: z.string().trim().min(3).max(120).optional(),
    rol: z.enum(['instructor', 'administrativo', 'admin']).optional(),
    cargo: z.string().trim().max(120).optional(),
    activo: z.boolean().optional(),
  }),
})
