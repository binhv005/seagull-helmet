import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../AdminAuthContext'
import { mediaUrl } from '../../utils/media'
import '../admin.css'

const PAGE_TITLES = {
  '/admin': 'Tổng quan hệ thống',
  '/admin/orders': 'Quản lý Đơn hàng',
  '/admin/products': 'Quản lý Sản phẩm',
  '/admin/categories': 'Quản lý Danh mục',
  '/admin/collections': 'Quản lý Lookbook',
  '/admin/news': 'Quản lý Tin tức',
  '/admin/contacts': 'Quản lý Liên hệ',
  '/admin/store': 'Cài đặt Cửa hàng',
  '/admin/users': 'Quản lý Tài khoản Admin',
  '/admin/audit-logs': 'Nhật ký Hoạt động',
  '/admin/profile': 'Tài khoản cá nhân',
}

export default function AdminLayout() {
  const { admin, logout, hasRole, toasts, dismissToast } = useAdminAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('seagull_admin_theme') || 'light'
    } catch {
      return 'light'
    }
  })

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    try {
      localStorage.setItem('seagull_admin_theme', next)
    } catch {
      // ignore
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login', { replace: true })
  }

  const pageTitle = PAGE_TITLES[location.pathname] || 'Quản trị SEAGULL HELMETS'
  const initials = (admin?.fullName || admin?.username || 'AD').slice(0, 2).toUpperCase()

  return (
    <div className="adm-shell" data-theme={theme}>
      {sidebarOpen && <div className="adm-scrim" onClick={() => setSidebarOpen(false)} />}

      <aside className={`adm-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <Link to="/admin" className="adm-brand">
          <img className="adm-brand__logo" src={mediaUrl('/images/logo.webp')} alt="SEAGULL HELMETS" />
          <div className="adm-brand__text">
            <strong>SEAGULL ADMIN</strong>
            <small>Helmet Operations</small>
          </div>
        </Link>

        <nav className="adm-nav">
          <div className="adm-nav__group">Vận hành</div>
          <NavLink to="/admin" end className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Tổng quan
          </NavLink>
          <NavLink to="/admin/orders" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Đơn hàng
          </NavLink>
          <NavLink to="/admin/contacts" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Liên hệ & Tư vấn
          </NavLink>

          <div className="adm-nav__group">Nội dung & Kho hàng</div>
          <NavLink to="/admin/products" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Sản phẩm
          </NavLink>
          <NavLink to="/admin/categories" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Danh mục
          </NavLink>
          <NavLink to="/admin/collections" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Lookbook
          </NavLink>
          <NavLink to="/admin/news" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Tin tức & Cẩm nang
          </NavLink>

          <div className="adm-nav__group">Hệ thống</div>
          <NavLink to="/admin/store" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            Cài đặt cửa hàng
          </NavLink>
          {hasRole('super_admin', 'admin') && (
            <>
              <NavLink to="/admin/users" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
                Tài khoản Admin
              </NavLink>
              <NavLink
                to="/admin/audit-logs"
                className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}
              >
                Nhật ký hoạt động
              </NavLink>
            </>
          )}
        </nav>

        <div className="adm-sidebar__footer">
          <a href="/" target="_blank" rel="noreferrer" className="adm-nav__link">
            ↗ Xem Storefront
          </a>
          <button
            type="button"
            className="adm-nav__link"
            style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%' }}
            onClick={handleLogout}
          >
            ⎋ Đăng xuất
          </button>
        </div>
      </aside>

      <div className="adm-main-wrap">
        <header className="adm-header">
          <div className="adm-header__left">
            <button
              type="button"
              className="adm-menu-toggle"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Mở menu"
            >
              ☰
            </button>
            <h1 className="adm-header__title">{pageTitle}</h1>
          </div>

          <div className="adm-header__right">
            <button type="button" className="adm-btn adm-btn--sm" onClick={toggleTheme}>
              {theme === 'light' ? '🌙 Tối' : '☀ Sáng'}
            </button>
            <Link to="/admin/profile" className="adm-user-pill">
              <span className="adm-user-pill__avatar">{initials}</span>
              <span>{admin?.fullName || admin?.username}</span>
            </Link>
          </div>
        </header>

        <main className="adm-content">
          <Outlet />
        </main>
      </div>

      {toasts.length > 0 && (
        <div className="adm-toasts" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`adm-toast adm-toast--${t.type}`}>
              <span>{t.message}</span>
              <button type="button" onClick={() => dismissToast(t.id)} aria-label="Đóng">
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
