import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AdminAuthProvider, useAdminAuth } from './AdminAuthContext'
import AdminLayout from './components/AdminLayout'
import { LoadingState } from './components/AdminUI'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import AdminOrders from './pages/AdminOrders'
import AdminContacts from './pages/AdminContacts'
import AdminProducts from './pages/AdminProducts'
import AdminCategories from './pages/AdminCategories'
import AdminCollections from './pages/AdminCollections'
import AdminNews from './pages/AdminNews'
import AdminStore from './pages/AdminStore'
import AdminUsers from './pages/AdminUsers'
import AdminAuditLogs from './pages/AdminAuditLogs'
import AdminProfile from './pages/AdminProfile'

function RequireAdmin({ children, roles }) {
  const { admin, loading, hasRole } = useAdminAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="adm-login-page">
        <LoadingState message="Đang kiểm tra phiên đăng nhập..." />
      </div>
    )
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (roles && !hasRole(...roles)) {
    return <Navigate to="/admin" replace />
  }

  return children
}

export default function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="contacts" element={<AdminContacts />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="collections" element={<AdminCollections />} />
          <Route path="news" element={<AdminNews />} />
          <Route path="store" element={<AdminStore />} />
          <Route
            path="users"
            element={
              <RequireAdmin roles={['super_admin', 'admin']}>
                <AdminUsers />
              </RequireAdmin>
            }
          />
          <Route
            path="audit-logs"
            element={
              <RequireAdmin roles={['super_admin', 'admin']}>
                <AdminAuditLogs />
              </RequireAdmin>
            }
          />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}
