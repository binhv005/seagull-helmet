import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import {
  ConfirmModal,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  StatusBadge,
  formatDateTime,
} from '../components/AdminUI'

const ROLES = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Admin' },
  { value: 'staff', label: 'Nhân viên' },
]

const blankForm = { username: '', email: '', fullName: '', password: '', role: 'staff', isActive: true }

export default function AdminUsers() {
  const { admin: currentAdmin, hasRole, notify } = useAdminAuth()
  const [users, setUsers] = useState([])
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalMode, setModalMode] = useState(null) // 'create' | 'edit'
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(blankForm)
  const [detail, setDetail] = useState(null)
  const [resetTarget, setResetTarget] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const isSuperAdmin = hasRole('super_admin')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.listUsers({ q: q.trim(), role: roleFilter, status: statusFilter })
      setUsers(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [q, roleFilter, statusFilter])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setForm(blankForm)
    setEditId(null)
    setModalMode('create')
  }

  const openEdit = (u) => {
    setForm({
      username: u.username,
      email: u.email,
      fullName: u.fullName,
      password: '',
      role: u.role,
      isActive: u.isActive,
    })
    setEditId(u.id)
    setModalMode('edit')
  }

  const openDetail = async (u) => {
    try {
      const res = await adminApi.getUser(u.id)
      setDetail(res)
    } catch (err) {
      notify('error', err.message)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (modalMode === 'create') {
        await adminApi.createUser({
          username: form.username.trim(),
          email: form.email.trim(),
          fullName: form.fullName.trim(),
          password: form.password,
          role: form.role,
          isActive: form.isActive,
        })
        notify('success', 'Đã tạo tài khoản quản trị mới')
      } else {
        await adminApi.updateUser(editId, {
          email: form.email.trim(),
          fullName: form.fullName.trim(),
          role: form.role,
          isActive: form.isActive,
        })
        notify('success', 'Đã cập nhật tài khoản quản trị')
      }
      setModalMode(null)
      load()
    } catch (err) {
      notify('error', err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!resetTarget) return
    setBusy(true)
    try {
      await adminApi.resetUserPassword(resetTarget.id, newPassword)
      notify('success', `Đã đặt lại mật khẩu cho "${resetTarget.username}"`)
      setResetTarget(null)
      setNewPassword('')
    } catch (err) {
      notify('error', err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await adminApi.deleteUser(deleteTarget.id)
      notify('success', `Đã xóa tài khoản "${deleteTarget.username}"`)
      setDeleteTarget(null)
      load()
    } catch (err) {
      notify('error', err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Quản lý Tài khoản Admin</h2>
          <p>Phân quyền truy cập (Super Admin, Admin, Nhân viên) và kiểm soát trạng thái tài khoản</p>
        </div>
        {isSuperAdmin && (
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreate}>
            + Thêm tài khoản
          </button>
        )}
      </div>

      <div className="adm-toolbar">
        <input
          className="adm-input"
          placeholder="Tìm theo tên đăng nhập, email, họ tên..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="adm-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">Tất cả vai trò</option>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="locked">Đã khóa</option>
        </select>
      </div>

      <div className="adm-panel">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : users.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Đăng nhập gần nhất</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentAdmin?.id
                  return (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.fullName}</strong> {isSelf && <span className="adm-badge adm-badge--neutral">Bạn</span>}
                        <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>
                          @{u.username} · {u.email}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={u.role === 'super_admin' ? 'warn' : u.role === 'admin' ? 'info' : 'neutral'} label={ROLES.find((r) => r.value === u.role)?.label || u.role} />
                      </td>
                      <td>
                        <StatusBadge status={u.isActive ? 'active' : 'locked'} />
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDateTime(u.lastLoginAt)}</td>
                      <td>
                        <div className="adm-actions">
                          <button type="button" className="adm-btn adm-btn--sm" onClick={() => openDetail(u)}>
                            Chi tiết
                          </button>
                          {isSuperAdmin && (
                            <>
                              <button type="button" className="adm-btn adm-btn--sm" onClick={() => openEdit(u)}>
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="adm-btn adm-btn--sm"
                                onClick={() => {
                                  setResetTarget(u)
                                  setNewPassword('')
                                }}
                              >
                                Đặt lại MK
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                                  onClick={() => setDeleteTarget(u)}
                                >
                                  Xóa
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalMode && (
        <Modal
          title={modalMode === 'create' ? 'Tạo tài khoản quản trị' : `Chỉnh sửa: @${form.username}`}
          onClose={() => setModalMode(null)}
          size="sm"
        >
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="adm-field">
              <label>Tên đăng nhập *</label>
              <input
                className="adm-input"
                required
                disabled={modalMode === 'edit'}
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Họ tên *</label>
              <input
                className="adm-input"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Email *</label>
              <input
                className="adm-input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            {modalMode === 'create' && (
              <div className="adm-field">
                <label>Mật khẩu (tối thiểu 8 ký tự) *</label>
                <input
                  className="adm-input"
                  type="password"
                  minLength={8}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            )}
            <div className="adm-field">
              <label>Vai trò *</label>
              <select
                className="adm-select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="adm-check">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Cho phép tài khoản hoạt động
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button type="button" className="adm-btn" onClick={() => setModalMode(null)} disabled={busy}>
                Hủy
              </button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
                {busy ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {detail && (
        <Modal title={`Hồ sơ: ${detail.user.fullName} (@${detail.user.username})`} onClose={() => setDetail(null)}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
            <div>
              <small style={{ color: 'var(--adm-text-muted)' }}>Email:</small> <strong>{detail.user.email}</strong>
            </div>
            <div>
              <small style={{ color: 'var(--adm-text-muted)' }}>Vai trò:</small> <strong>{detail.user.role}</strong>
            </div>
            <div>
              <small style={{ color: 'var(--adm-text-muted)' }}>Trạng thái:</small>{' '}
              <StatusBadge status={detail.user.isActive ? 'active' : 'locked'} />
            </div>
            <div>
              <small style={{ color: 'var(--adm-text-muted)' }}>Đăng nhập gần nhất:</small>{' '}
              <span>{formatDateTime(detail.user.lastLoginAt)}</span>
            </div>
          </div>

          <h4 style={{ margin: '0 0 8px' }}>Lịch sử thao tác gần đây</h4>
          {detail.recentLogs.length === 0 ? (
            <EmptyState message="Chưa có hoạt động nào." />
          ) : (
            <div className="adm-table-wrap" style={{ border: '1px solid var(--adm-border)', borderRadius: 8 }}>
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Hành động</th>
                    <th>Chi tiết</th>
                    <th>Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.recentLogs.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <span className="adm-badge adm-badge--neutral">{l.action}</span>
                      </td>
                      <td>{l.summary}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{formatDateTime(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}

      {resetTarget && (
        <Modal title={`Đặt lại mật khẩu: @${resetTarget.username}`} onClose={() => setResetTarget(null)} size="sm">
          <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setResetTarget(null)} disabled={busy}>
                Hủy
              </button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
                {busy ? 'Đang lưu...' : 'Đặt lại'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Xóa tài khoản quản trị"
          message={`Bạn có chắc muốn xóa tài khoản "@${deleteTarget.username}"?`}
          confirmLabel="Xóa tài khoản"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
