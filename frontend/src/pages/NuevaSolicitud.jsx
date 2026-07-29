import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  Send,
  CheckCircle2,
  Info,
  CalendarDays,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import Toast from '../components/Toast.jsx'

const MAX_MB = 5
const ACCEPT = '.pdf,.png,.jpg,.jpeg'

const TIPOS = [
  { value: 'salud', label: 'Salud / EPS', max: 30 },
  { value: 'calamidad', label: 'Calamidad doméstica', max: 5 },
  { value: 'academico', label: 'Académico', max: 3 },
  { value: 'laboral', label: 'Laboral / Etapa productiva', max: 10 },
  { value: 'personal', label: 'Personal', max: 3 },
]

function fmtSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

// Fecha de hoy en formato YYYY-MM-DD (hora local, no UTC)
function hoyLocal() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export default function NuevaSolicitud() {
  const { user } = useAuth()
  const { crearPermiso } = useData()
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const hoy = hoyLocal()

  const [form, setForm] = useState({
    documento: user?.documento || '',
    nombre: user?.nombre || '',
    tipo: 'personal',
    fechaInicio: '',
    fechaFin: '',
    descripcion: '',
  })
  const [files, setFiles] = useState([])
  const [errors, setErrors] = useState({})
  const [drag, setDrag] = useState(false)
  const [toast, setToast] = useState(null)
  const [sending, setSending] = useState(false)

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (!form.documento.trim()) e.documento = 'Ingresa el número de documento'
    else if (!/^\d{6,12}$/.test(form.documento.trim())) e.documento = 'Debe tener entre 6 y 12 dígitos'
    if (!form.nombre.trim()) e.nombre = 'Ingresa el nombre completo'
    if (!form.fechaInicio) e.fechaInicio = 'Selecciona la fecha de inicio'
    else if (form.fechaInicio < hoy) e.fechaInicio = 'No puedes seleccionar una fecha anterior a hoy'
    if (!form.fechaFin) e.fechaFin = 'Selecciona la fecha final'
    if (form.fechaInicio && form.fechaFin && form.fechaFin < form.fechaInicio)
      e.fechaFin = 'La fecha final no puede ser anterior a la de inicio'
    if (!form.descripcion.trim()) e.descripcion = 'Describe el motivo del permiso'
    else if (form.descripcion.trim().length < 15) e.descripcion = 'Detalla un poco más el motivo (mín. 15 caracteres)'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const addFiles = (list) => {
    const incoming = Array.from(list)
    const valid = []
    for (const f of incoming) {
      const okType = /\.(pdf|png|jpe?g)$/i.test(f.name)
      const okSize = f.size <= MAX_MB * 1024 * 1024
      if (okType && okSize) valid.push({ nombre: f.name, size: f.size, file: f })
      else if (!okType) setToast({ type: 'danger', msg: `Formato no permitido: ${f.name}` })
      else setToast({ type: 'danger', msg: `${f.name} supera ${MAX_MB} MB` })
    }
    if (valid.length) setFiles((prev) => [...prev, ...valid])
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDrag(false)
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) {
      setToast({ type: 'danger', msg: 'Revisa los campos marcados en el formulario' })
      return
    }
    setSending(true)
    try {
      const fd = new FormData()
      fd.append('documento', form.documento.trim())
      fd.append('nombre', form.nombre.trim())
      fd.append('tipo', form.tipo)
      fd.append('fechaInicio', form.fechaInicio)
      fd.append('fechaFin', form.fechaFin)
      fd.append('motivo', form.descripcion.trim())
      files.forEach((f) => f.file && fd.append('adjuntos', f.file))
      await crearPermiso(fd)
      setToast({ type: 'success', msg: 'Solicitud enviada correctamente' })
      setTimeout(() => navigate('/gestion'), 1000)
    } catch (err) {
      setSending(false)
      setToast({ type: 'danger', msg: err.message || 'No se pudo enviar la solicitud' })
    }
  }

  return (
    <div className="form-layout">
      <form className="card form-card" onSubmit={submit} noValidate>
        <h2 className="h2" style={{ marginBottom: 4 }}>
          Datos del permiso
        </h2>
        <p className="muted" style={{ fontSize: '0.88rem', marginBottom: 22 }}>
          Completa la información. Los campos con <span className="req">*</span> son obligatorios.
        </p>

        <div className="form-grid">
          <div>
            <label className="field-label" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-soft)', marginBottom: 7 }}>
              Número de documento <span className="req">*</span>
            </label>
            <input
              className={`input ${errors.documento ? 'field-error' : ''}`}
              value={form.documento}
              onChange={(e) => set('documento', e.target.value.replace(/\D/g, ''))}
              placeholder="Ej: 1005432187"
              inputMode="numeric"
            />
            {errors.documento && <div className="err-text">{errors.documento}</div>}
          </div>

          <div>
            <label style={labelStyle}>
              Nombre completo <span className="req">*</span>
            </label>
            <input
              className={`input ${errors.nombre ? 'field-error' : ''}`}
              value={form.nombre}
              onChange={(e) => set('nombre', e.target.value)}
              placeholder="Nombres y apellidos"
            />
            {errors.nombre && <div className="err-text">{errors.nombre}</div>}
          </div>

          <div className="full">
            <label style={labelStyle}>
              Tipo de permiso <span className="req">*</span>
            </label>
            <select className="input" value={form.tipo} onChange={(e) => set('tipo', e.target.value)}>
              {TIPOS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label} — máx. {t.max} día(s)
                </option>
              ))}
            </select>
            <div className="field-note">
              Cada tipo tiene un límite de días según el reglamento.
            </div>
          </div>

          <div>
            <label style={labelStyle}>
              Fecha de inicio <span className="req">*</span>
            </label>
            <input
              type="date"
              className={`input ${errors.fechaInicio ? 'field-error' : ''}`}
              value={form.fechaInicio}
              min={hoy}
              onChange={(e) => set('fechaInicio', e.target.value)}
            />
            {errors.fechaInicio && <div className="err-text">{errors.fechaInicio}</div>}
          </div>

          <div>
            <label style={labelStyle}>
              Fecha final <span className="req">*</span>
            </label>
            <input
              type="date"
              className={`input ${errors.fechaFin ? 'field-error' : ''}`}
              value={form.fechaFin}
              min={form.fechaInicio || hoy}
              onChange={(e) => set('fechaFin', e.target.value)}
            />
            {errors.fechaFin && <div className="err-text">{errors.fechaFin}</div>}
          </div>

          <div className="full">
            <label style={labelStyle}>
              Descripción del motivo <span className="req">*</span>
            </label>
            <textarea
              className={`input textarea ${errors.descripcion ? 'field-error' : ''}`}
              value={form.descripcion}
              onChange={(e) => set('descripcion', e.target.value)}
              placeholder="Explica de forma clara el motivo del permiso solicitado…"
            />
            {errors.descripcion ? (
              <div className="err-text">{errors.descripcion}</div>
            ) : (
              <div className="field-note">{form.descripcion.length} caracteres</div>
            )}
          </div>

          <div className="full">
            <label style={labelStyle}>Archivos adjuntos (PDF o imágenes)</label>
            <div
              className={`dropzone ${drag ? 'drag' : ''}`}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDrag(true)
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
            >
              <UploadCloud size={30} style={{ marginBottom: 8 }} />
              <div>
                Arrastra tus archivos aquí o <b>haz clic para seleccionar</b>
              </div>
              <div className="field-note">PDF, PNG, JPG · máx. {MAX_MB} MB por archivo</div>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                multiple
                hidden
                onChange={(e) => addFiles(e.target.files)}
              />
            </div>

            {files.length > 0 && (
              <div className="file-list">
                {files.map((f, i) => (
                  <div className="file-row" key={i}>
                    <div className="fico">
                      {/\.pdf$/i.test(f.nombre) ? <FileText size={17} /> : <ImageIcon size={17} />}
                    </div>
                    <div className="file-row-text">
                      <b>{f.nombre}</b>
                      <span>{fmtSize(f.size)}</span>
                    </div>
                    <button
                      type="button"
                      className="file-remove"
                      onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      aria-label="Quitar archivo"
                    >
                      <X size={17} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={sending}>
            <Send size={17} /> {sending ? 'Enviando…' : 'Enviar solicitud'}
          </button>
        </div>
      </form>

      <aside className="card side-card">
        <h3>
          <Info size={17} style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--sena-green)' }} />
          Antes de enviar
        </h3>
        <p className="muted" style={{ fontSize: '0.86rem' }}>
          Ten en cuenta estas recomendaciones para agilizar la aprobación de tu permiso.
        </p>
        <ul className="tip-list">
          <li>
            <CheckCircle2 size={17} />
            Adjunta el soporte correspondiente (incapacidad, citación, invitación, etc.).
          </li>
          <li>
            <CheckCircle2 size={17} />
            Verifica que las fechas coincidan con el periodo real del permiso.
          </li>
          <li>
            <CheckCircle2 size={17} />
            Describe el motivo con claridad para facilitar la revisión.
          </li>
          <li>
            <CalendarDays size={17} />
            Solicita con anticipación siempre que sea posible.
          </li>
        </ul>
      </aside>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}

const labelStyle = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 600,
  color: 'var(--ink-soft)',
  marginBottom: 7,
}
