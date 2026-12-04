import { useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import { StatusBadge, formatDateTime } from '../components/AdminUI'

export default function AdminProfile() {
  const { admin, notify } = useAdminAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      notify('error', 'Mật khẩu xác nhận không khớp.')
      return
    }
    setSaving(true)
    try {
      await adminApi.changePassword({ currentPassword, newPassword })
      notify('success', 'Đã đổi mật khẩu thành công.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      notify('error', err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Tài khoản cá nhân</h2>
          <p>Thông tin phiên đăng nhập và bảo mật mật khẩu</p>
        </div>
      </div>

      <div className="adm-grid-equal">
        <section className="adm-panel">
          <div className="adm-panel__head">
            <h3>Thông tin tài khoản</h3>
          </div>
          <div className="adm-panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Họ tên</div>
              <strong>{admin?.fullName}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Tên đăng nhập</div>
              <strong>@{admin?.username}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Email</div>
              <strong>{admin?.email}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Vai trò</div>
              <StatusBadge status={admin?.role === 'super_admin' ? 'warn' : 'info'} label={admin?.role} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Đăng nhập gần nhất</div>
              <span>{formatDateTime(admin?.lastLoginAt)}</span>
            </div>
          </div>
        </section>

        <section className="adm-panel">
          <div className="adm-panel__head">
            <h3>Đổi mật khẩu</h3>
          </div>
          <div className="adm-panel__body">
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="adm-field">
                <label>Mật khẩu hiện tại *</label>
                <input
                  className="adm-input"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label>Mật khẩu mới (tối thiểu 8 ký tự) *</label>
                <input
                  className="adm-input"
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="adm-field">
                <label>Xác nhận mật khẩu mới *</label>
                <input
                  className="adm-input"
                  type="password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                  {saving ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
