import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  ExternalLink,
  FolderTree,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Newspaper,
  Package,
  ShoppingBag,
  Store,
  Sun,
  Users,
} from 'lucide-react'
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
            <LayoutDashboard size={17} strokeWidth={1.9} />
            <span>Tổng quan</span>
          </NavLink>
          <NavLink to="/admin/orders" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            <ShoppingBag size={17} strokeWidth={1.9} />
            <span>Đơn hàng</span>
          </NavLink>
          <NavLink to="/admin/contacts" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            <MessageSquare size={17} strokeWidth={1.9} />
            <span>Liên hệ & Tư vấn</span>
          </NavLink>

          <div className="adm-nav__group">Nội dung & Kho hàng</div>
          <NavLink to="/admin/products" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            <Package size={17} strokeWidth={1.9} />
            <span>Sản phẩm</span>
          </NavLink>
          <NavLink to="/admin/categories" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            <FolderTree size={17} strokeWidth={1.9} />
            <span>Danh mục</span>
          </NavLink>
          <NavLink to="/admin/collections" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            <Images size={17} strokeWidth={1.9} />
            <span>Lookbook</span>
          </NavLink>
          <NavLink to="/admin/news" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            <Newspaper size={17} strokeWidth={1.9} />
            <span>Tin tức & Cẩm nang</span>
          </NavLink>

          <div className="adm-nav__group">Hệ thống</div>
          <NavLink to="/admin/store" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
            <Store size={17} strokeWidth={1.9} />
            <span>Cài đặt cửa hàng</span>
          </NavLink>
          {hasRole('super_admin', 'admin') && (
            <>
              <NavLink to="/admin/users" className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}>
                <Users size={17} strokeWidth={1.9} />
                <span>Tài khoản Admin</span>
              </NavLink>
              <NavLink
                to="/admin/audit-logs"
                className={({ isActive }) => `adm-nav__link ${isActive ? 'is-active' : ''}`}
              >
                <Activity size={17} strokeWidth={1.9} />
                <span>Nhật ký hoạt động</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="adm-sidebar__footer">
          <a href="/" target="_blank" rel="noreferrer" className="adm-nav__link">
            <ExternalLink size={17} strokeWidth={1.9} />
            <span>Xem Storefront</span>
          </a>
          <button
            type="button"
            className="adm-nav__link"
            style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%' }}
            onClick={handleLogout}
          >
            <LogOut size={17} strokeWidth={1.9} />
            <span>Đăng xuất</span>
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
              <Menu size={18} />
            </button>
            <h1 className="adm-header__title">{pageTitle}</h1>
          </div>

          <div className="adm-header__right">
            <button type="button" className="adm-btn adm-btn--sm" onClick={toggleTheme}>
              {theme === 'light' ? (
                <>
                  <Moon size={15} /> Tối
                </>
              ) : (
                <>
                  <Sun size={15} /> Sáng
                </>
              )}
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
