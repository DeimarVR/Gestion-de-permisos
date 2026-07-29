import { useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts'
import { FileSpreadsheet, FileText, Percent, Timer, CheckCircle2, FileStack } from 'lucide-react'
import { api } from '../services/api.js'
import Toast from '../components/Toast.jsx'
import { exportarExcel, exportarReportePDF } from '../utils/reportes.js'

const TIPO_LABEL = {
  salud: 'Salud / EPS',
  calamidad: 'Calamidad',
  academico: 'Académico',
  laboral: 'Laboral',
  personal: 'Personal',
}
const BAR_COLORS = ['#39a900', '#2f8c00', '#fdc300', '#ff7900', '#2e9e4f']

export default function Reportes() {
  const [stats, setStats] = useState(null)
  const [permisos, setPermisos] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    ;(async () => {
      try {
        const [s, p] = await Promise.all([api.stats(), api.listPermisos()])
        setStats(s)
        setPermisos(p.permisos)
      } catch (err) {
        setToast({ type: 'danger', msg: err.message })
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  if (loading || !stats) {
    return <div className="empty-state">Cargando indicadores…</div>
  }

  const { totales, kpis, porTipoPermiso } = stats

  const cards = [
    { label: 'Total de solicitudes', value: totales.total, icon: FileStack, color: '#39a900', bg: '#eaf7e1' },
    { label: 'Tasa de aprobación', value: `${kpis.tasaAprobacion}%`, icon: Percent, color: '#2e9e4f', bg: '#e6f6ec' },
    { label: 'Tiempo de respuesta', value: `${kpis.tiempoRespuesta} d`, icon: Timer, color: '#e8a400', bg: '#fdf3dc' },
    { label: 'Solicitudes resueltas', value: kpis.resueltas, icon: CheckCircle2, color: '#39a900', bg: '#eaf7e1' },
  ]

  const barData = (porTipoPermiso || []).map((t) => ({ tipo: TIPO_LABEL[t.tipo] || t.tipo, valor: t.valor }))

  const exportExcel = () => {
    if (!permisos.length) return setToast({ type: 'danger', msg: 'No hay datos para exportar' })
    exportarExcel(permisos)
    setToast({ type: 'success', msg: 'Excel generado' })
  }
  const exportPDF = () => {
    exportarReportePDF(stats)
    setToast({ type: 'success', msg: 'Informe PDF generado' })
  }

  return (
    <>
      <div className="table-toolbar">
        <p className="muted" style={{ fontSize: '0.9rem' }}>Indicadores y exportación de datos</p>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={exportPDF}>
            <FileText size={17} /> Informe PDF
          </button>
          <button className="btn btn-primary" onClick={exportExcel}>
            <FileSpreadsheet size={17} /> Exportar Excel
          </button>
        </div>
      </div>

      <div className="stat-grid">
        {cards.map((c) => (
          <div className="card stat" key={c.label}>
            <div className="stat-top">
              <div className="stat-ico" style={{ background: c.bg, color: c.color }}>
                <c.icon size={22} />
              </div>
            </div>
            <div>
              <div className="stat-value">{c.value}</div>
              <div className="stat-label">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card chart-card">
        <div className="chart-head">
          <div>
            <h3>Solicitudes por tipo de permiso</h3>
            <p>Cantidad de solicitudes según su categoría</p>
          </div>
        </div>
        {barData.length === 0 ? (
          <div style={{ height: 260, display: 'grid', placeItems: 'center' }} className="muted">
            No hay datos para mostrar
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef2ee" />
              <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#8a938d' }} allowDecimals={false} />
              <YAxis type="category" dataKey="tipo" tickLine={false} axisLine={false} width={110} tick={{ fontSize: 12, fill: '#4a5750' }} />
              <Tooltip cursor={{ fill: '#f4fbef' }} contentStyle={{ borderRadius: 12, border: '1px solid #e6ebe6', fontSize: 13 }} />
              <Bar dataKey="valor" name="Solicitudes" radius={[0, 6, 6, 0]}>
                {barData.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}
