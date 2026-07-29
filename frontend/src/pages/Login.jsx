import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, ShieldCheck, LayoutDashboard, FileCheck2 } from 'lucide-react'
import SenaLogo from '../components/SenaLogo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const DEMO_PASSWORD = 'Sena.2025*'
const DEMO = [
  { rol: 'Directora', correo: 'admin@sena.edu.co' },
  { rol: 'Instructor', correo: 'instructor@sena.edu.co' },
  { rol: 'Administrativo', correo: 'administrativo@sena.edu.co' },
]

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user, navigate])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const res = await login(correo, password)
    setLoading(false)
    if (res.ok) navigate('/dashboard')
    else setError(res.error)
  }

  const fill = (c) => {
    setCorreo(c)
    setPassword(DEMO_PASSWORD)
    setError('')
  }

  return (
    <div className="login-wrap">
      <section className="login-hero">
        <div>
          <div className="login-hero-badge">
            <ShieldCheck size={15} /> Plataforma institucional
          </div>
          <h1>
            Gestión integral de
            <br />
            permisos SENA
          </h1>
          <p>
            Solicita, controla y aprueba permisos de aprendices, instructores y personal
            administrativo desde un solo lugar. Rápido, transparente y confiable.
          </p>

          <div className="login-features">
            <div className="login-feature">
              <div className="login-feature-icon">
                <FileCheck2 size={19} />
              </div>
              Solicitudes en línea con soporte de archivos adjuntos
            </div>
            <div className="login-feature">
              <div className="login-feature-icon">
                <LayoutDashboard size={19} />
              </div>
              Panel de control con indicadores en tiempo real
            </div>
            <div className="login-feature">
              <div className="login-feature-icon">
                <ShieldCheck size={19} />
              </div>
              Trazabilidad y control de cada trámite
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', opacity: 0.85 }}>
          Servicio Nacional de Aprendizaje · República de Colombia
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div style={{ marginBottom: 22, display: 'flex', alignItems: 'center', gap: 12 }}>
            <SenaLogo size={46} />
            <div>
              <b style={{ fontSize: '1.05rem', display: 'block' }}>SENA</b>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                Gestión de Permisos
              </span>
            </div>
          </div>

          <h2>Iniciar sesión</h2>
          <p className="muted" style={{ marginBottom: 24, fontSize: '0.9rem' }}>
            Acceso obligatorio para todos los usuarios
          </p>

          {error && <div className="login-error">{error}</div>}

          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="correo">Usuario o correo institucional</label>
              <div className="input-icon">
                <Mail size={18} />
                <input
                  id="correo"
                  className="input with-icon"
                  type="text"
                  placeholder="usuario@sena.edu.co"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password">Contraseña</label>
              <div className="input-icon">
                <Lock size={18} />
                <input
                  id="password"
                  className="input with-icon"
                  type={show ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-eye"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              {loading ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>


          <div className="login-hint">
            <b>Acceso de demostración</b> — contraseña <b>Sena.2025*</b>. Haz clic en un perfil para
            autocompletar:
            <div className="demo-chips">
              {DEMO.map((d) => (
                <button key={d.correo} className="demo-chip" onClick={() => fill(d.correo)}>
                  {d.rol}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
