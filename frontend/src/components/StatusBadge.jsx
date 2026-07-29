const LABELS = {
  aprobado: 'Aprobado',
  pendiente: 'Pendiente',
  rechazado: 'Rechazado',
}

export default function StatusBadge({ estado }) {
  return (
    <span className={`badge badge-${estado}`}>
      <span className="dot" />
      {LABELS[estado] || estado}
    </span>
  )
}
