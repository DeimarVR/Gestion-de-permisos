import { useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  FileStack,
  CheckCircle2,
  Clock,
  XCircle,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'
import { useData } from '../context/DataContext.jsx'

const COLORS = {
  aprobado: '#2e9e4f',
  pendiente: '#e8a400',
  rechazado: '#d64545',
}

const TIPOS = ['instructor', 'administrativo', 'admin']

function monthLabel(dateStr) {
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  const d = new Date(dateStr)
  return meses[d.getMonth()]
}

export default function Dashboard() {
  const { permisos } = useData()
  const [tipo, setTipo] = useState('todos')
  const [estado, setEstado] = useState('todos')
  const [rango, setRango] = useState('todos')

  const filtrados = useMemo(() => {
    const now = new Date()
    return permisos.filter((p) => {
      if (tipo !== 'todos' && p.tipoUsuario !== tipo) return false
      if (estado !== 'todos' && p.estado !== estado) return false
      if (rango !== 'todos') {
        const dias = rango === '7' ? 7 : rango === '30' ? 30 : 90
        const limite = new Date(now)
        limite.setDate(limite.getDate() - dias)
        if (new Date(p.creado) < limite) return false
      }
      return true
    })
  }, [permisos, tipo, estado, rango])

  const stats = useMemo(() => {
    const total = filtrados.length
    return {
      total,
      aprobado: filtrados.filter((p) => p.estado === 'aprobado').length,
      pendiente: filtrados.filter((p) => p.estado === 'pendiente').length,
      rechazado: filtrados.filter((p) => p.estado === 'rechazado').length,
    }
  }, [filtrados])

  const barData = useMemo(() => {
    const map = new Map()
    filtrados.forEach((p) => {
      const m = monthLabel(p.creado)
      if (!map.has(m)) map.set(m, { mes: m, aprobado: 0, pendiente: 0, rechazado: 0 })
      map.get(m)[p.estado] += 1
    })
    const order = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
    return Array.from(map.values()).sort((a, b) => order.indexOf(a.mes) - order.indexOf(b.mes))
  }, [filtrados])

  const pieData = [
    { name: 'Aprobados', value: stats.aprobado, key: 'aprobado' },
    { name: 'Pendientes', value: stats.pendiente, key: 'pendiente' },
    { name: 'Rechazados', value: stats.rechazado, key: 'rechazado' },
  ].filter((d) => d.value > 0)

  const tasaAprob = stats.total ? Math.round((stats.aprobado / stats.total) * 100) : 0

  const cards = [
    {
      label: 'Total de solicitudes',
      value: stats.total,
      icon: FileStack,
      color: '#39a900',
      bg: '#eaf7e1',
      trend: null,
      up: true,
    },
    {
      label: 'Aprobados',
      value: stats.aprobado,
      icon: CheckCircle2,
      color: '#2e9e4f',
      bg: '#e6f6ec',
      trend: `${tasaAprob}% tasa`,
      up: true,
    },
    {
      label: 'Pendientes',
      value: stats.pendiente,
      icon: Clock,
      color: '#e8a400',
      bg: '#fdf3dc',
      trend: 'Por revisar',
      up: true,
    },
    {
      label: 'Rechazados',
      value: stats.rechazado,
      icon: XCircle,
      color: '#d64545',
      bg: '#fdeaea',
      trend: null,
      up: false,
    },
  ]

  return (
    <>
      <div className="filters">
        <span className="filter-label">Filtrar:</span>
        <select className="filter-select" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="todos">Todos los usuarios</option>
          {TIPOS.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
        <select className="filter-select" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="todos">Todos los estados</option>
          <option value="aprobado">Aprobados</option>
          <option value="pendiente">Pendientes</option>
          <option value="rechazado">Rechazados</option>
        </select>
        <select className="filter-select" value={rango} onChange={(e) => setRango(e.target.value)}>
          <option value="todos">Todo el periodo</option>
          <option value="7">Últimos 7 días</option>
          <option value="30">Últimos 30 días</option>
          <option value="90">Últimos 90 días</option>
        </select>
      </div>

      <div className="stat-grid">
        {cards.map((c) => (
          <div className="card stat" key={c.label}>
            <div className="stat-top">
              <div className="stat-ico" style={{ background: c.bg, color: c.color }}>
                <c.icon size={22} />
              </div>
              {c.trend && (
                <span className={`stat-trend ${c.up ? 'trend-up' : 'trend-down'}`}>
                  {c.up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {c.trend}
                </span>
              )}
            </div>
            <div>
              <div className="stat-value">{c.value}</div>
              <div className="stat-label">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card chart-card">
          <div className="chart-head">
            <div>
              <h3>Solicitudes por periodo</h3>
              <p>Distribución mensual según estado</p>
            </div>
          </div>
          {barData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} barGap={4} barCategoryGap={22}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2ee" />
                <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#8a938d' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#8a938d' }} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: '#f4fbef' }}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e6ebe6', fontSize: 13 }}
                />
                <Bar dataKey="aprobado" name="Aprobados" fill={COLORS.aprobado} radius={[5, 5, 0, 0]} />
                <Bar dataKey="pendiente" name="Pendientes" fill={COLORS.pendiente} radius={[5, 5, 0, 0]} />
                <Bar dataKey="rechazado" name="Rechazados" fill={COLORS.rechazado} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
          <div className="legend">
            <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.aprobado }} />Aprobados</span>
            <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.pendiente }} />Pendientes</span>
            <span className="legend-item"><span className="legend-dot" style={{ background: COLORS.rechazado }} />Rechazados</span>
          </div>
        </div>

        <div className="card chart-card">
          <div className="chart-head">
            <div>
              <h3>Estado general</h3>
              <p>Proporción de solicitudes</p>
            </div>
          </div>
          {pieData.length === 0 ? (
            <EmptyChart />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {pieData.map((d) => (
                      <Cell key={d.key} fill={COLORS[d.key]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e6ebe6', fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ textAlign: 'center', marginTop: -160, marginBottom: 120, pointerEvents: 'none' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1 }}>{stats.total}</div>
                <div className="muted" style={{ fontSize: '0.82rem' }}>solicitudes</div>
              </div>
              <div className="legend" style={{ justifyContent: 'center' }}>
                {pieData.map((d) => (
                  <span className="legend-item" key={d.key}>
                    <span className="legend-dot" style={{ background: COLORS[d.key] }} />
                    {d.name} · {d.value}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}

function EmptyChart() {
  return (
    <div style={{ height: 280, display: 'grid', placeItems: 'center' }} className="muted">
      No hay datos para los filtros seleccionados
    </div>
  )
}
