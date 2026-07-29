import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, CalendarDays, X, CheckCircle2 } from 'lucide-react'
import { api } from '../services/api.js'
import StatusBadge from '../components/StatusBadge.jsx'
import Toast from '../components/Toast.jsx'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const TIPOS = {
  salud: { label: 'Salud', color: '#39a900' },
  calamidad: { label: 'Calamidad', color: '#d64545' },
  academico: { label: 'Académico', color: '#2f6fed' },
  laboral: { label: 'Laboral', color: '#ff7900' },
  personal: { label: 'Personal', color: '#8a5cf6' },
}

function ymd(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
function fmtLargo(s) {
  try {
    return new Date(s + 'T00:00:00').toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
  } catch {
    return s
  }
}

export default function Calendario() {
  const [permisos, setPermisos] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [diaSel, setDiaSel] = useState(null)
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })

  useEffect(() => {
    ;(async () => {
      try {
        const { permisos } = await api.listPermisos({ estado: 'aprobado' })
        setPermisos(permisos)
      } catch (err) {
        setToast({ type: 'danger', msg: err.message })
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const semanas = useMemo(() => {
    const y = cursor.getFullYear()
    const m = cursor.getMonth()
    const primero = new Date(y, m, 1)
    const offset = (primero.getDay() + 6) % 7
    const inicio = new Date(y, m, 1 - offset)
    const celdas = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(inicio)
      d.setDate(inicio.getDate() + i)
      celdas.push(d)
    }
    const rows = []
    for (let i = 0; i < 42; i += 7) rows.push(celdas.slice(i, i + 7))
    return rows.filter((row) => row.some((d) => d.getMonth() === m))
  }, [cursor])

  const permisosDelDia = (d) => {
    const s = ymd(d)
    return permisos.filter((p) => p.fechaInicio <= s && s <= p.fechaFin)
  }

  const hoy = ymd(new Date())
  const mesActual = cursor.getMonth()

  // Resumen: permisos que tocan el mes visible
  const delMes = useMemo(() => {
    const first = ymd(new Date(cursor.getFullYear(), mesActual, 1))
    const last = ymd(new Date(cursor.getFullYear(), mesActual + 1, 0))
    return permisos.filter((p) => p.fechaInicio <= last && p.fechaFin >= first)
  }, [permisos, cursor, mesActual])

  return (
    <>
      <div className="cal-toolbar">
        <div className="cal-nav">
          <button className="cal-arrow" onClick={() => setCursor(new Date(cursor.getFullYear(), mesActual - 1, 1))} aria-label="Mes anterior">
            <ChevronLeft size={18} />
          </button>
          <div className="cal-month">
            {MESES[mesActual]} <span>{cursor.getFullYear()}</span>
          </div>
          <button className="cal-arrow" onClick={() => setCursor(new Date(cursor.getFullYear(), mesActual + 1, 1))} aria-label="Mes siguiente">
            <ChevronRight size={18} />
          </button>
          <button className="btn btn-ghost cal-hoy" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)) }}>
            Hoy
          </button>
        </div>
        <div className="cal-summary">
          <CheckCircle2 size={16} style={{ color: 'var(--sena-green)' }} />
          <b>{delMes.length}</b> permiso{delMes.length === 1 ? '' : 's'} aprobado{delMes.length === 1 ? '' : 's'} este mes
        </div>
      </div>

      <div className="cal-legend">
        {Object.entries(TIPOS).map(([k, t]) => (
          <span className="legend-item" key={k}>
            <span className="legend-dot" style={{ background: t.color }} /> {t.label}
          </span>
        ))}
      </div>

      <div className="card cal-card">
        {loading ? (
          <div className="empty-state">Cargando calendario…</div>
        ) : (
          <>
            <div className="cal-grid cal-head">
              {DIAS.map((d) => (
                <div key={d} className="cal-dow">{d}</div>
              ))}
            </div>
            {semanas.map((row, i) => (
              <div className="cal-grid" key={i}>
                {row.map((d) => {
                  const delMesCel = d.getMonth() === mesActual
                  const esFinde = d.getDay() === 0 || d.getDay() === 6
                  const items = permisosDelDia(d)
                  const esHoy = ymd(d) === hoy
                  return (
                    <button
                      key={ymd(d)}
                      className={`cal-cell ${delMesCel ? '' : 'cal-out'} ${esHoy ? 'cal-today' : ''} ${esFinde && delMesCel ? 'cal-weekend' : ''} ${items.length ? 'cal-has' : ''}`}
                      onClick={() => items.length && setDiaSel({ fecha: ymd(d), items })}
                      disabled={!items.length}
                    >
                      <span className={`cal-num ${esHoy ? 'cal-num-today' : ''}`}>{d.getDate()}</span>
                      <span className="cal-events">
                        {items.slice(0, 3).map((p) => (
                          <span
                            key={p.id}
                            className="cal-event"
                            style={{ background: (TIPOS[p.tipo]?.color || '#39a900') + '1a', color: TIPOS[p.tipo]?.color || '#2f8c00' }}
                          >
                            <span className="cal-dot" style={{ background: TIPOS[p.tipo]?.color || '#39a900' }} />
                            {p.nombre.split(' ')[0]}
                          </span>
                        ))}
                        {items.length > 3 && <span className="cal-more">+{items.length - 3} más</span>}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </>
        )}
      </div>

      {!loading && permisos.length === 0 && (
        <div className="empty-state" style={{ marginTop: 8 }}>
          <CalendarDays size={40} />
          <p>No hay permisos aprobados para mostrar todavía.</p>
        </div>
      )}

      {diaSel && (
        <div className="modal-overlay" onClick={() => setDiaSel(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div className="stat-ico" style={{ background: 'var(--sena-green-soft)', color: 'var(--sena-green-dark)' }}>
                <CalendarDays size={20} />
              </div>
              <div className="modal-head-text">
                <b style={{ textTransform: 'capitalize' }}>{fmtLargo(diaSel.fecha)}</b>
                <br />
                <span>{diaSel.items.length} permiso{diaSel.items.length === 1 ? '' : 's'} aprobado{diaSel.items.length === 1 ? '' : 's'}</span>
              </div>
              <button className="modal-close" onClick={() => setDiaSel(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {diaSel.items.map((p) => (
                <div key={p.id} className="cal-day-item">
                  <span className="cal-dot" style={{ background: TIPOS[p.tipo]?.color || '#39a900', width: 10, height: 10 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: '0.9rem' }}>{p.nombre}</b>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {p.codigo} · {TIPOS[p.tipo]?.label || p.tipo} · {p.fechaInicio} al {p.fechaFin}
                    </div>
                  </div>
                  <StatusBadge estado={p.estado} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}
