import { useEffect, useState } from 'react'
import { History, LogIn, FilePlus2, Check, X, UserPlus, UserCog, Shield } from 'lucide-react'
import { api } from '../services/api.js'
import Toast from '../components/Toast.jsx'

const ACTION_META = {
  LOGIN: { label: 'Inicio de sesión', icon: LogIn, color: '#39a900' },
  REGISTER: { label: 'Registro', icon: UserPlus, color: '#39a900' },
  CREAR_PERMISO: { label: 'Creó solicitud', icon: FilePlus2, color: '#2f8c00' },
  APROBAR_PERMISO: { label: 'Aprobó solicitud', icon: Check, color: '#2e9e4f' },
  RECHAZAR_PERMISO: { label: 'Rechazó solicitud', icon: X, color: '#d64545' },
  CREAR_USUARIO: { label: 'Creó usuario', icon: UserPlus, color: '#2f8c00' },
  ACTUALIZAR_USUARIO: { label: 'Actualizó usuario', icon: UserCog, color: '#e8a400' },
}

function fmtFechaHora(iso) {
  try {
    return new Date(iso).toLocaleString('es-CO', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  } catch {
    return iso
  }
}
function initials(n = '') {
  return n.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
}

export default function Auditoria() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    ;(async () => {
      try {
        const { logs } = await api.auditoria()
        setLogs(logs)
      } catch (err) {
        setToast({ type: 'danger', msg: err.message })
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  return (
    <>
      <div className="card" style={{ padding: 0 }}>
        <div className="chart-head" style={{ padding: '20px 22px 0' }}>
          <div>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={18} style={{ color: 'var(--sena-green)' }} /> Registro de actividad
            </h3>
            <p>Últimas {logs.length} acciones registradas en el sistema</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Cargando…</div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <History size={44} />
            <p>Aún no hay actividad registrada.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Actor</th>
                  <th>Acción</th>
                  <th>Detalle</th>
                  <th>IP</th>
                  <th>Fecha y hora</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => {
                  const meta = ACTION_META[l.action] || { label: l.action, icon: History, color: '#8a938d' }
                  const Icon = meta.icon
                  return (
                    <tr key={l.id}>
                      <td>
                        <div className="cell-name">
                          <div className="avatar">{initials(l.actor)}</div>
                          <div>
                            <b>{l.actor}</b>
                            <span style={{ textTransform: 'capitalize' }}>{l.rol || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, color: meta.color }}>
                          <Icon size={16} /> {meta.label}
                        </span>
                      </td>
                      <td className="muted" style={{ fontSize: '0.84rem' }}>
                        {l.details?.codigo || l.details?.correo || l.entity}
                      </td>
                      <td className="muted" style={{ fontSize: '0.82rem' }}>{l.ip || '—'}</td>
                      <td style={{ fontSize: '0.85rem' }}>{fmtFechaHora(l.fecha)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}
