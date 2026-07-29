import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  LogOut,
  Bell,
  Search,
  Menu,
  Users,
  History,
  FileBarChart,
  UserCog,
  CheckCheck,
  CheckCircle2,
  XCircle,
  Info,
  CalendarDays,
  Building2,
} from 'lucide-react'
import SenaLogo from './SenaLogo.jsx'
import Avatar from './Avatar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useData } from '../context/DataContext.jsx'
import { api } from '../services/api.js'

const PAGE_META = {
  '/dashboard': { title: 'Panel de control', sub: 'Resumen general de solicitudes de permisos' },
  '/nueva-solicitud': { title: 'Nueva solicitud', sub: 'Registra una solicitud de permiso' },
  '/gestion': { title: 'Gestión de solicitudes', sub: 'Revisa, aprueba o rechaza solicitudes' },
  '/usuarios': { title: 'Gestión de usuarios', sub: 'Administra cuentas y roles del sistema' },
  '/auditoria': { title: 'Historial de auditoría', sub: 'Trazabilidad de acciones del sistema' },
  '/reportes': { title: 'Reportes e indicadores', sub: 'Métricas y exportación de datos' },
  '/cuenta': { title: 'Mi cuenta', sub: 'Perfil y seguridad' },
  '/calendario': { title: 'Calendario de permisos', sub: 'Permisos aprobados por día' },
  '/estructura': { title: 'Estructura de formación', sub: 'Centros, programas y fichas' },
}

const NOTI_ICON = { success: CheckCircle2, danger: XCircle, info: Info }

function initials(nombre = '') {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

export default function Layout() {
  const { user, logout, esAdmin } = useAuth()
  const { stats } = useData()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const [notis, setNotis] = useState([])
  const [noLeidas, setNoLeidas] = useState(0)
  const [notiOpen, setNotiOpen] = useState(false)
  const notiRef = useRef(null)

  const cargarNotis = async () => {
    try {
      const { notificaciones, noLeidas } = await api.notificaciones()
      setNotis(notificaciones)
      setNoLeidas(noLeidas)
    } catch {
      /* silencioso */
    }
  }

  useEffect(() => {
    cargarNotis()
    const t = setInterval(cargarNotis, 30000)
    return () => clearInterval(t)
  }, [location.pathname])

  useEffect(() => {
    const onClick = (e) => {
      if (notiRef.current && !notiRef.current.contains(e.target)) setNotiOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const abrirNotis = async () => {
    const abriendo = !notiOpen
    setNotiOpen(abriendo)
    if (abriendo && noLeidas > 0) {
      try {
        await api.leerNotificaciones()
        setNoLeidas(0)
        setNotis((prev) => prev.map((n) => ({ ...n, leida: true })))
      } catch {
        /* silencioso */
      }
    }
  }

  const meta = PAGE_META[location.pathname] || { title: 'SENA', sub: '' }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const nav = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Panel de control' },
    { to: '/nueva-solicitud', icon: FilePlus2, label: 'Nueva solicitud' },
    { to: '/gestion', icon: ClipboardList, label: 'Gestión de solicitudes', badge: stats.pendiente },
    { to: '/calendario', icon: CalendarDays, label: 'Calendario' },
  ]
  if (esAdmin) nav.push({ to: '/reportes', icon: FileBarChart, label: 'Reportes' })

  const adminNav = [
    { to: '/usuarios', icon: Users, label: 'Usuarios' },
    { to: '/auditoria', icon: History, label: 'Auditoría' },
  ]

  return (
    <div className="app-shell">
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <SenaLogo size={40} />
          <div className="sidebar-brand-text">
            <b>SENA</b>
            <span>Gestión de Permisos</span>
          </div>
        </div>

        <nav className="nav">
          <div className="nav-label">Menú principal</div>
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <item.icon size={19} />
              {item.label}
              {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
            </NavLink>
          ))}

          {esAdmin && (
            <>
              <div className="nav-label">Administración</div>
              {adminNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  <item.icon size={19} />
                  {item.label}
                </NavLink>
              ))}
            </>
          )}

          <div className="nav-label">Cuenta</div>
          <NavLink
            to="/cuenta"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setOpen(false)}
          >
            <UserCog size={19} />
            Mi cuenta
          </NavLink>
          <button className="nav-item" onClick={handleLogout} style={{ textAlign: 'left' }}>
            <LogOut size={19} />
            Cerrar sesión
          </button>
        </nav>

        <div className="sidebar-foot">
          <NavLink
            to="/cuenta"
            className={({ isActive }) => `user-chip user-chip-link ${isActive ? 'active' : ''}`}
            onClick={() => setOpen(false)}
            title="Ver mi cuenta"
          >
            <Avatar nombre={user?.nombre} avatarUrl={user?.avatarUrl} size={38} />
            <div className="user-chip-text">
              <b>{user?.nombre}</b>
              <span style={{ textTransform: 'capitalize' }}>{user?.rol}</span>
            </div>
          </NavLink>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn hamburger" onClick={() => setOpen(true)} aria-label="Menú">
            <Menu size={20} />
          </button>
          <div className="topbar-title">
            <b>{meta.title}</b>
            <span>{meta.sub}</span>
          </div>
          <div className="topbar-spacer" />
          <div className="topbar-search">
            <Search size={17} />
            <input placeholder="Buscar solicitud, documento…" aria-label="Buscar" />
          </div>
          <div style={{ position: 'relative' }} ref={notiRef}>
            <button className="icon-btn" aria-label="Notificaciones" onClick={abrirNotis}>
              <Bell size={19} />
              {noLeidas > 0 && <span className="noti-count">{noLeidas > 9 ? '9+' : noLeidas}</span>}
            </button>
            {notiOpen && (
              <div className="noti-panel">
                <div className="noti-head">
                  <b>Notificaciones</b>
                  {noLeidas > 0 && (
                    <span style={{ fontSize: '0.76rem', color: 'var(--sena-green-dark)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <CheckCheck size={14} /> marcadas como leídas
                    </span>
                  )}
                </div>
                <div className="noti-list">
                  {notis.length === 0 ? (
                    <div className="noti-empty">No tienes notificaciones.</div>
                  ) : (
                    notis.map((n) => {
                      const Icon = NOTI_ICON[n.tipo] || Info
                      const color =
                        n.tipo === 'success' ? 'var(--status-aprobado)' : n.tipo === 'danger' ? 'var(--status-rechazado)' : 'var(--sena-green)'
                      return (
                        <div key={n.id} className="noti-item" style={{ opacity: n.leida ? 0.7 : 1 }}>
                          <Icon size={17} style={{ color, flexShrink: 0, marginTop: 2 }} />
                          <div>
                            <b style={{ fontSize: '0.86rem' }}>{n.titulo}</b>
                            <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>{n.mensaje}</div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
