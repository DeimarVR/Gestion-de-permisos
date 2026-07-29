import { useEffect, useState } from 'react'
import { UserPlus, X, ShieldCheck, Check, Ban } from 'lucide-react'
import { api } from '../services/api.js'
import Toast from '../components/Toast.jsx'

const ROLES = ['instructor', 'administrativo', 'admin']

function initials(n = '') {
  return n.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
}

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [modal, setModal] = useState(false)

  const cargar = async () => {
    setLoading(true)
    try {
      const { usuarios } = await api.listUsuarios()
      setUsuarios(usuarios)
    } catch (err) {
      setToast({ type: 'danger', msg: err.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const cambiarRol = async (u, rol) => {
    try {
      const { usuario } = await api.actualizarUsuario(u.id, { rol })
      setUsuarios((prev) => prev.map((x) => (x.id === u.id ? { ...x, rol: usuario.rol } : x)))
      setToast({ type: 'success', msg: `Rol actualizado: ${usuario.nombre}` })
    } catch (err) {
      setToast({ type: 'danger', msg: err.message })
    }
  }

  const toggleActivo = async (u) => {
    try {
      const { usuario } = await api.actualizarUsuario(u.id, { activo: !u.activo })
      setUsuarios((prev) => prev.map((x) => (x.id === u.id ? { ...x, activo: usuario.activo } : x)))
      setToast({ type: usuario.activo ? 'success' : 'danger', msg: `${usuario.nombre} ${usuario.activo ? 'activado' : 'desactivado'}` })
    } catch (err) {
      setToast({ type: 'danger', msg: err.message })
    }
  }

  return (
    <>
      <div className="table-toolbar">
        <p className="muted" style={{ fontSize: '0.9rem' }}>
          {usuarios.length} usuarios registrados
        </p>
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setModal(true)}>
          <UserPlus size={17} /> Nuevo usuario
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state">Cargando…</div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Documento</th>
                  <th>Rol</th>
                  <th>Solicitudes</th>
                  <th>Estado</th>
                  <th style={{ textAlign: 'right' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="cell-name">
                        <div className="avatar">{initials(u.nombre)}</div>
                        <div>
                          <b>{u.nombre}</b>
                          <span>{u.correo}</span>
                        </div>
                      </div>
                    </td>
                    <td>{u.documento}</td>
                    <td>
                      <select
                        className="filter-select"
                        value={u.rol}
                        onChange={(e) => cambiarRol(u, e.target.value)}
                        style={{ padding: '6px 10px' }}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r.charAt(0).toUpperCase() + r.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>{u._count?.permisos ?? 0}</td>
                    <td>
                      <span className={`badge ${u.activo ? 'badge-aprobado' : 'badge-rechazado'}`}>
                        <span className="dot" />
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className={`mini-btn ${u.activo ? 'reject' : 'approve'}`}
                          title={u.activo ? 'Desactivar' : 'Activar'}
                          onClick={() => toggleActivo(u)}
                        >
                          {u.activo ? <Ban size={16} /> : <Check size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <NuevoUsuarioModal
          onClose={() => setModal(false)}
          onCreated={(u) => {
            setUsuarios((prev) => [{ ...u, _count: { permisos: 0 } }, ...prev])
            setToast({ type: 'success', msg: `Usuario creado: ${u.nombre}` })
            setModal(false)
          }}
          onError={(msg) => setToast({ type: 'danger', msg })}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}

function NuevoUsuarioModal({ onClose, onCreated, onError }) {
  const [form, setForm] = useState({ nombre: '', correo: '', documento: '', password: '', rol: 'instructor', cargo: '' })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { usuario } = await api.crearUsuario(form)
      onCreated(usuario)
    } catch (err) {
      const detalle = err.details?.[0]?.mensaje
      onError(detalle ? `${err.message}: ${detalle}` : err.message)
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="stat-ico" style={{ background: 'var(--sena-green-soft)', color: 'var(--sena-green-dark)' }}>
            <ShieldCheck size={20} />
          </div>
          <div className="modal-head-text">
            <b>Nuevo usuario</b>
            <br />
            <span>Crea una cuenta con su rol correspondiente</span>
          </div>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="full">
                <label style={lbl}>Nombre completo</label>
                <input className="input" required value={form.nombre} onChange={(e) => set('nombre', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Correo</label>
                <input className="input" type="email" required value={form.correo} onChange={(e) => set('correo', e.target.value)} />
              </div>
              <div>
                <label style={lbl}>Documento</label>
                <input className="input" required value={form.documento} onChange={(e) => set('documento', e.target.value.replace(/\D/g, ''))} />
              </div>
              <div>
                <label style={lbl}>Rol</label>
                <select className="input" value={form.rol} onChange={(e) => set('rol', e.target.value)}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={lbl}>Contraseña</label>
                <input className="input" type="password" required value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Mín. 8, mayús, minús y número" />
              </div>
              <div className="full">
                <label style={lbl}>Cargo / Ficha (opcional)</label>
                <input className="input" value={form.cargo} onChange={(e) => set('cargo', e.target.value)} />
              </div>
            </div>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose} style={{ flex: 1 }}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 1 }}>
              {saving ? 'Creando…' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const lbl = { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 7 }
