import { useRef, useState } from 'react'
import { User, Lock, Save, ShieldCheck, Check, X, Eye, EyeOff, Camera } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../services/api.js'
import Avatar from '../components/Avatar.jsx'
import Toast from '../components/Toast.jsx'

// Reglas de contraseña (deben coincidir con la validación del backend)
const REGLAS = [
  { key: 'len', label: 'Al menos 8 caracteres', test: (v) => v.length >= 8 },
  { key: 'may', label: 'Una mayúscula', test: (v) => /[A-Z]/.test(v) },
  { key: 'min', label: 'Una minúscula', test: (v) => /[a-z]/.test(v) },
  { key: 'num', label: 'Un número', test: (v) => /\d/.test(v) },
]

export default function Cuenta() {
  const { user, updateUser } = useAuth()
  const [toast, setToast] = useState(null)

  const [nombre, setNombre] = useState(user?.nombre || '')
  const [savingPerfil, setSavingPerfil] = useState(false)

  const fileRef = useRef(null)
  const [subiendoFoto, setSubiendoFoto] = useState(false)

  const subirFoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setToast({ type: 'danger', msg: 'La foto no puede superar 2 MB' })
      return
    }
    setSubiendoFoto(true)
    try {
      const { user: actualizado } = await api.uploadAvatar(file)
      updateUser({ avatarUrl: actualizado.avatarUrl })
      setToast({ type: 'success', msg: 'Foto actualizada' })
    } catch (err) {
      setToast({ type: 'danger', msg: err.message })
    } finally {
      setSubiendoFoto(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const [pw, setPw] = useState({ actual: '', nueva: '', confirmar: '' })
  const [showPw, setShowPw] = useState(false)
  const [savingPw, setSavingPw] = useState(false)

  const reglasOk = REGLAS.map((r) => ({ ...r, ok: r.test(pw.nueva) }))
  const todasOk = reglasOk.every((r) => r.ok)
  const coincide = pw.nueva.length > 0 && pw.nueva === pw.confirmar
  const pwValida = pw.actual.length > 0 && todasOk && coincide

  const guardarPerfil = async (e) => {
    e.preventDefault()
    setSavingPerfil(true)
    try {
      const { user: actualizado } = await api.updatePerfil({ nombre })
      updateUser({ nombre: actualizado.nombre })
      setToast({ type: 'success', msg: 'Perfil actualizado' })
    } catch (err) {
      setToast({ type: 'danger', msg: err.message })
    } finally {
      setSavingPerfil(false)
    }
  }

  const cambiarPassword = async (e) => {
    e.preventDefault()
    if (!pwValida) return
    setSavingPw(true)
    try {
      await api.changePassword(pw.actual, pw.nueva)
      setPw({ actual: '', nueva: '', confirmar: '' })
      setToast({ type: 'success', msg: 'Contraseña actualizada' })
    } catch (err) {
      const detalle = err.details?.[0]?.mensaje
      setToast({ type: 'danger', msg: detalle ? `${err.message}: ${detalle}` : err.message })
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <div className="form-layout">
      <div>
        <form className="card form-card" onSubmit={guardarPerfil} style={{ marginBottom: 20 }}>
          <h2 className="h2" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <User size={19} style={{ color: 'var(--sena-green)' }} /> Datos del perfil
          </h2>
          <p className="muted" style={{ fontSize: '0.88rem', marginBottom: 20 }}>
            Puedes actualizar tu nombre y tu foto. La ficha, el cargo y el rol los asigna la administración.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
            <Avatar nombre={user?.nombre} avatarUrl={user?.avatarUrl} size={72} />
            <div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => fileRef.current?.click()}
                disabled={subiendoFoto}
              >
                <Camera size={17} /> {subiendoFoto ? 'Subiendo…' : 'Cambiar foto'}
              </button>
              <div className="field-note" style={{ marginTop: 6 }}>PNG, JPG o WEBP · máx. 2 MB</div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={subirFoto} />
            </div>
          </div>

          <div className="form-grid">
            <div className="full">
              <label style={lbl}>Nombre completo</label>
              <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="full">
              <label style={lbl}>Cargo / Ficha</label>
              <input className="input" value={user?.cargo || 'No asignado'} disabled style={ro} />
              <div className="field-note">Este dato lo asigna y verifica la administración del SENA.</div>
            </div>
            <div className="full">
              <label style={lbl}>Rol</label>
              <input className="input" value={user?.rol || ''} disabled style={{ ...ro, textTransform: 'capitalize' }} />
            </div>
            <div className="full">
              <label style={lbl}>Correo</label>
              <input className="input" value={user?.correo || ''} disabled style={ro} />
              <div className="field-note">El correo no se puede cambiar.</div>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={savingPerfil || !nombre.trim()}>
              <Save size={17} /> {savingPerfil ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </form>

        <form className="card form-card" onSubmit={cambiarPassword}>
          <h2 className="h2" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Lock size={19} style={{ color: 'var(--sena-green)' }} /> Cambiar contraseña
          </h2>
          <p className="muted" style={{ fontSize: '0.88rem', marginBottom: 20 }}>
            Confirma tu contraseña actual e ingresa la nueva dos veces.
          </p>

          <div className="form-grid">
            <div className="full">
              <label style={lbl}>Contraseña actual</label>
              <div className="input-icon">
                <input
                  className="input"
                  type={showPw ? 'text' : 'password'}
                  required
                  value={pw.actual}
                  onChange={(e) => setPw((p) => ({ ...p, actual: e.target.value }))}
                />
                <button type="button" className="input-eye" onClick={() => setShowPw((s) => !s)}>
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label style={lbl}>Nueva contraseña</label>
              <input
                className="input"
                type={showPw ? 'text' : 'password'}
                required
                value={pw.nueva}
                onChange={(e) => setPw((p) => ({ ...p, nueva: e.target.value }))}
              />
            </div>
            <div>
              <label style={lbl}>Confirmar nueva contraseña</label>
              <input
                className={`input ${pw.confirmar && !coincide ? 'field-error' : ''}`}
                type={showPw ? 'text' : 'password'}
                required
                value={pw.confirmar}
                onChange={(e) => setPw((p) => ({ ...p, confirmar: e.target.value }))}
              />
              {pw.confirmar && !coincide && <div className="err-text">Las contraseñas no coinciden</div>}
            </div>
          </div>

          {(pw.nueva || pw.confirmar) && (
            <div className="pw-checklist">
              {reglasOk.map((r) => (
                <span key={r.key} className={`pw-rule ${r.ok ? 'ok' : ''}`}>
                  {r.ok ? <Check size={14} /> : <X size={14} />} {r.label}
                </span>
              ))}
              <span className={`pw-rule ${coincide ? 'ok' : ''}`}>
                {coincide ? <Check size={14} /> : <X size={14} />} Las contraseñas coinciden
              </span>
            </div>
          )}

          <div className="form-actions">
            <button className="btn btn-primary" disabled={savingPw || !pwValida}>
              <Save size={17} /> {savingPw ? 'Guardando…' : 'Cambiar contraseña'}
            </button>
          </div>
        </form>
      </div>

      <aside className="card side-card">
        <h3>
          <ShieldCheck size={17} style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--sena-green)' }} />
          Tu cuenta
        </h3>
        <div style={{ marginTop: 12 }}>
          <div className="user-chip" style={{ padding: 0 }}>
            <Avatar nombre={user?.nombre} avatarUrl={user?.avatarUrl} size={38} />
            <div className="user-chip-text">
              <b>{user?.nombre}</b>
              <span style={{ textTransform: 'capitalize' }}>{user?.rol}</span>
            </div>
          </div>
          <p className="muted" style={{ fontSize: '0.84rem', marginTop: 14 }}>
            Documento: {user?.documento}
          </p>
        </div>
      </aside>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}

const lbl = { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 7 }
const ro = { opacity: 0.75, cursor: 'not-allowed', background: 'var(--line-soft)' }
