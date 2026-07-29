// Catálogo de tipos de permiso con sus reglas (máximo de días).
export const TIPOS_PERMISO = {
  salud: { label: 'Salud / EPS', maxDias: 30, requiereSoporte: true },
  calamidad: { label: 'Calamidad doméstica', maxDias: 5, requiereSoporte: true },
  academico: { label: 'Académico', maxDias: 3, requiereSoporte: false },
  laboral: { label: 'Laboral / Etapa productiva', maxDias: 10, requiereSoporte: false },
  personal: { label: 'Personal', maxDias: 3, requiereSoporte: false },
}

export const TIPOS_KEYS = Object.keys(TIPOS_PERMISO)

// Días calendario entre dos fechas (inclusivo).
export function diasEntre(inicio, fin) {
  const ms = new Date(fin).setHours(0, 0, 0, 0) - new Date(inicio).setHours(0, 0, 0, 0)
  return Math.floor(ms / (1000 * 60 * 60 * 24)) + 1
}
