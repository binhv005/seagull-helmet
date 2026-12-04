import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../AdminAuthContext'
import { mediaUrl } from '../../utils/media'
import '../admin.css'

export default function AdminLogin() {
  const { admin, loading, login } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && admin) {
    const dest = location.state?.from || '/admin'
    return <Navigate to={dest} replace />
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.')
      return
    }
    setSubmitting(true)
    try {
      await login(username.trim(), password)
      const dest = location.state?.from || '/admin'
      navigate(dest, { replace: true })
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="adm-login-page">
      <div className="adm-login-box">
        <img className="adm-login-logo" src={mediaUrl('/images/logo.webp')} alt="SEAGULL HELMETS" />
        <h1>SEAGULL Admin</h1>
        <p>Đăng nhập để quản lý đơn hàng, sản phẩm và nội dung cửa hàng.</p>

        {error && <div className="adm-alert">{error}</div>}

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="adm-field">
            <label htmlFor="adm-username">Tên đăng nhập hoặc Email</label>
            <input
              id="adm-username"
              className="adm-input"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              disabled={submitting}
            />
          </div>

          <div className="adm-field">
            <label htmlFor="adm-password">Mật khẩu</label>
            <input
              id="adm-password"
              className="adm-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={submitting}
            />
          </div>

          <button type="submit" className="adm-btn adm-btn--primary" disabled={submitting} style={{ marginTop: 4 }}>
            {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  )
}
