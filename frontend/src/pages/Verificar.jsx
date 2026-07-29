import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ShieldCheck, ShieldX, Loader2 } from 'lucide-react'
import SenaLogo from '../components/SenaLogo.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { api } from '../services/api.js'

export default function Verificar() {
  const { codigo } = useParams()
  const [estado, setEstado] = useState('cargando') // cargando | valido | invalido | error
  const [data, setData] = useState(null)
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await api.verificar(codigo)
        if (res.valido) {
          setData(res.permiso)
          setEstado('valido')
        } else {
          setMensaje(res.mensaje || 'Permiso no encontrado')
          setEstado('invalido')
        }
      } catch (err) {
        if (err.status === 404) {
          setMensaje('No existe un permiso con ese código.')
          setEstado('invalido')
        } else {
          setMensaje(err.message)
          setEstado('error')
        }
      }
    })()
  }, [codigo])

  return (
    <div style={wrap}>
      <div className="card" style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <SenaLogo size={44} />
          <div>
            <b style={{ fontSize: '1.05rem', display: 'block' }}>SENA</b>
            <span className="muted" style={{ fontSize: '0.82rem' }}>Verificación de permisos</span>
          </div>
        </div>

        {estado === 'cargando' && (
          <div style={center}>
            <Loader2 size={34} className="spin" style={{ color: 'var(--sena-green)' }} />
            <p className="muted" style={{ marginTop: 12 }}>Verificando código {codigo}…</p>
          </div>
        )}

        {estado === 'valido' && data && (
          <>
            <div style={{ ...banner, background: 'var(--sena-green-soft)', color: 'var(--sena-green-dark)' }}>
              <ShieldCheck size={30} />
              <div>
                <b style={{ fontSize: '1.05rem' }}>Permiso auténtico</b>
                <div style={{ fontSize: '0.85rem' }}>Este documento fue emitido por la plataforma del SENA.</div>
              </div>
            </div>

            <div style={{ marginTop: 20 }}>
              <Row k="Código" v={data.codigo} />
              <Row k="Estado" v={<StatusBadge estado={data.estado} />} />
              <Row k="Solicitante" v={data.nombre} />
              <Row k="Documento" v={data.documento} />
              <Row k="Tipo" v={data.tipo} />
              <Row k="Vigencia" v={`${data.fechaInicio} al ${data.fechaFin}`} />
              <Row k="Revisado por" v={data.revisadoPor || '—'} />
              <Row k="Emitido" v={data.emitido} />
            </div>
          </>
        )}

        {(estado === 'invalido' || estado === 'error') && (
          <div style={{ ...banner, background: 'var(--status-rechazado-bg)', color: 'var(--status-rechazado)' }}>
            <ShieldX size={30} />
            <div>
              <b style={{ fontSize: '1.05rem' }}>No verificado</b>
              <div style={{ fontSize: '0.85rem' }}>{mensaje}</div>
            </div>
          </div>
        )}

        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <Link to="/login" className="muted" style={{ fontSize: '0.85rem', textDecoration: 'underline' }}>
            Ir a la plataforma
          </Link>
        </div>
      </div>

      <style>{`.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="detail-row">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  )
}

const wrap = {
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  padding: 24,
  background: 'var(--bg)',
}
const cardStyle = { width: '100%', maxWidth: 460, padding: '28px 30px' }
const center = { textAlign: 'center', padding: '30px 0' }
const banner = { display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderRadius: 14 }
