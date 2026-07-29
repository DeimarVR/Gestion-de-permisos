import { useMemo, useState } from 'react'
import {
  Eye,
  Check,
  X,
  FileText,
  Image as ImageIcon,
  Inbox,
  Search,
  Paperclip,
  Download,
} from 'lucide-react'
import { useData } from '../context/DataContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../services/api.js'
import StatusBadge from '../components/StatusBadge.jsx'
import Toast from '../components/Toast.jsx'
import { exportarPermisoPDF } from '../utils/pdf.js'

// URL absoluta del adjunto (para abrirlo en una pestaña nueva)
function fileUrl(u) {
  if (!u) return '#'
  return u.startsWith('http') ? u : `${api.base}${u}`
}

const FILTROS = [
  { key: 'todos', label: 'Todas' },
  { key: 'pendiente', label: 'Pendientes' },
  { key: 'aprobado', label: 'Aprobadas' },
  { key: 'rechazado', label: 'Rechazadas' },
]

function initials(n = '') {
  return n.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
}
function fmtFecha(s) {
  if (!s) return '—'
  const d = new Date(s)
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Gestion() {
  const { permisos, revisarPermiso, loading } = useData()
  const { esAdmin, user } = useAuth()
  const [filtro, setFiltro] = useState('todos')
  const [query, setQuery] = useState('')
  const [detalle, setDetalle] = useState(null)
  const [rechazando, setRechazando] = useState(null) // permiso a rechazar (abre modal de motivo)
  const [toast, setToast] = useState(null)

  // Solo la directora (admin) revisa, y nunca su propia solicitud
  const puedeRevisar = (p) => esAdmin && p.solicitanteId !== user?.id

  const lista = useMemo(() => {
    return permisos.filter((p) => {
      if (filtro !== 'todos' && p.estado !== filtro) return false
      if (query.trim()) {
        const q = query.toLowerCase()
        return (
          p.nombre.toLowerCase().includes(q) ||
          p.documento.includes(q) ||
          (p.codigo || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [permisos, filtro, query])

  const accion = async (p, estado, comentario) => {
    try {
      const actualizado = await revisarPermiso(p.id, estado, comentario)
      setToast({
        type: estado === 'aprobado' ? 'success' : 'danger',
        msg: `Solicitud ${p.codigo} ${estado === 'aprobado' ? 'aprobada' : 'rechazada'}`,
      })
      setDetalle((d) => (d && d.id === p.id ? actualizado : d))
    } catch (err) {
      setToast({ type: 'danger', msg: err.message || 'No se pudo actualizar la solicitud' })
    }
  }

  // Confirma el rechazo con el motivo escrito en el modal
  const confirmarRechazo = async (motivo) => {
    const p = rechazando
    setRechazando(null)
    await accion(p, 'rechazado', motivo)
  }

  return (
    <>
      <div className="table-toolbar">
        <div className="seg">
          {FILTROS.map((f) => (
            <button
              key={f.key}
              className={filtro === f.key ? 'active' : ''}
              onClick={() => setFiltro(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="topbar-search" style={{ marginLeft: 'auto', display: 'flex' }}>
          <Search size={17} />
          <input
            placeholder="Buscar por nombre, documento o ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        {lista.length === 0 ? (
          <div className="empty-state">
            <Inbox size={46} />
            <p>No hay solicitudes que coincidan con el filtro.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Solicitante</th>
                  <th>Tipo</th>
                  <th>Periodo</th>
                  <th>Adjuntos</th>
                  <th>Estado</th>
                  <th style={{ textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="cell-name">
                        <div className="avatar">{initials(p.nombre)}</div>
                        <div>
                          <b>{p.nombre}</b>
                          <span>
                            {p.codigo} · Doc. {p.documento}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="type-tag">
                        {p.tipoUsuario.charAt(0).toUpperCase() + p.tipoUsuario.slice(1)}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.86rem' }}>{fmtFecha(p.fechaInicio)}</div>
                      <div className="muted" style={{ fontSize: '0.78rem' }}>
                        al {fmtFecha(p.fechaFin)}
                      </div>
                    </td>
                    <td>
                      {p.adjuntos?.length ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--ink-soft)', fontSize: '0.85rem' }}>
                          <Paperclip size={14} /> {p.adjuntos.length}
                        </span>
                      ) : (
                        <span className="muted" style={{ fontSize: '0.85rem' }}>—</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge estado={p.estado} />
                      {p.estado === 'rechazado' && p.comentarioRevision && (
                        <div
                          title={p.comentarioRevision}
                          style={{
                            fontSize: '0.74rem',
                            color: 'var(--status-rechazado)',
                            marginTop: 5,
                            maxWidth: 220,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Motivo: {p.comentarioRevision}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="mini-btn" title="Ver detalle" onClick={() => setDetalle(p)}>
                          <Eye size={16} />
                        </button>
                        {puedeRevisar(p) && (
                          <>
                            <button
                              className="mini-btn approve"
                              title="Aprobar"
                              disabled={p.estado === 'aprobado'}
                              onClick={() => accion(p, 'aprobado')}
                              style={p.estado === 'aprobado' ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
                            >
                              <Check size={16} />
                            </button>
                            <button
                              className="mini-btn reject"
                              title="Rechazar"
                              disabled={p.estado === 'rechazado'}
                              onClick={() => setRechazando(p)}
                              style={p.estado === 'rechazado' ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
                            >
                              <X size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {detalle && (
        <DetalleModal
          permiso={detalle}
          puedeRevisar={puedeRevisar(detalle)}
          onClose={() => setDetalle(null)}
          onAprobar={() => accion(detalle, 'aprobado')}
          onRechazar={() => setRechazando(detalle)}
          onPDF={() => exportarPermisoPDF(detalle)}
        />
      )}

      {rechazando && (
        <RechazoModal
          permiso={rechazando}
          onCancel={() => setRechazando(null)}
          onConfirm={confirmarRechazo}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}

function DetalleModal({ permiso: p, puedeRevisar, onClose, onAprobar, onRechazar, onPDF }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="avatar">{initials(p.nombre)}</div>
          <div className="modal-head-text">
            <b>{p.nombre}</b>
            <br />
            <span>
              {p.codigo} · Documento {p.documento}
            </span>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-row">
            <div className="k">Estado</div>
            <div className="v">
              <StatusBadge estado={p.estado} />
            </div>
          </div>
          <div className="detail-row">
            <div className="k">Tipo de usuario</div>
            <div className="v" style={{ textTransform: 'capitalize' }}>
              {p.tipoUsuario}
            </div>
          </div>
          <div className="detail-row">
            <div className="k">Tipo de permiso</div>
            <div className="v">{p.tipoLabel || p.tipo || '—'}</div>
          </div>
          <div className="detail-row">
            <div className="k">Fecha de inicio</div>
            <div className="v">{fmtFecha(p.fechaInicio)}</div>
          </div>
          <div className="detail-row">
            <div className="k">Fecha final</div>
            <div className="v">{fmtFecha(p.fechaFin)}</div>
          </div>
          <div className="detail-row">
            <div className="k">Fecha de registro</div>
            <div className="v">{fmtFecha(p.creado)}</div>
          </div>
          <div className="detail-row">
            <div className="k">Motivo</div>
            <div className="v">{p.descripcion || p.motivo}</div>
          </div>
          {p.estado === 'rechazado' && p.comentarioRevision && (
            <div className="detail-row">
              <div className="k">Motivo del rechazo</div>
              <div className="v" style={{ color: 'var(--status-rechazado)' }}>{p.comentarioRevision}</div>
            </div>
          )}
          <div className="detail-row">
            <div className="k">Adjuntos</div>
            <div className="v">
              {p.adjuntos?.length ? (
                <div className="detail-files">
                  {p.adjuntos.map((a, i) => (
                    <a
                      className="detail-file detail-file-link"
                      key={i}
                      href={fileUrl(a.url)}
                      target="_blank"
                      rel="noreferrer"
                      title="Ver archivo"
                    >
                      {/\.pdf$/i.test(a.nombre) ? <FileText size={14} /> : <ImageIcon size={14} />}
                      {a.nombre}
                      <Eye size={13} style={{ marginLeft: 2, opacity: 0.7 }} />
                    </a>
                  ))}
                </div>
              ) : (
                <span className="muted">Sin archivos adjuntos</span>
              )}
            </div>
          </div>
        </div>

        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onPDF} style={{ flex: puedeRevisar ? '0 0 auto' : 1 }}>
            <Download size={17} /> PDF
          </button>
          {puedeRevisar && (
            <>
              <button
                className="btn btn-reject"
                onClick={onRechazar}
                disabled={p.estado === 'rechazado'}
                style={{ flex: 1 }}
              >
                <X size={17} /> Rechazar
              </button>
              <button
                className="btn btn-approve"
                onClick={onAprobar}
                disabled={p.estado === 'aprobado'}
                style={{ flex: 1 }}
              >
                <Check size={17} /> Aprobar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function RechazoModal({ permiso: p, onCancel, onConfirm }) {
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const valido = motivo.trim().length >= 5

  const submit = async (e) => {
    e.preventDefault()
    if (!valido) return
    setEnviando(true)
    await onConfirm(motivo.trim())
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="stat-ico" style={{ background: 'var(--status-rechazado-bg)', color: 'var(--status-rechazado)' }}>
            <X size={20} />
          </div>
          <div className="modal-head-text">
            <b>Rechazar solicitud {p.codigo}</b>
            <br />
            <span>Indica el motivo del rechazo</span>
          </div>
          <button className="modal-close" onClick={onCancel} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body">
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 7 }}>
              Motivo del rechazo <span className="req">*</span>
            </label>
            <textarea
              className="input textarea"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Explica al solicitante por qué se rechaza (mín. 5 caracteres)…"
              autoFocus
            />
            <div className="field-note">Este mensaje le llegará al solicitante en su notificación.</div>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onCancel} style={{ flex: 1 }}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-reject" disabled={!valido || enviando} style={{ flex: 1 }}>
              <X size={17} /> {enviando ? 'Rechazando…' : 'Rechazar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
