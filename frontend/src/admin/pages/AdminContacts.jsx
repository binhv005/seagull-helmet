import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import {
  ConfirmModal,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Pagination,
  formatDateTime,
} from '../components/AdminUI'

const CONTACT_STATUSES = [
  { value: 'new', label: 'Mới' },
  { value: 'in_progress', label: 'Đang xử lý' },
  { value: 'resolved', label: 'Đã xử lý' },
]

export default function AdminContacts() {
  const { hasRole, notify } = useAdminAuth()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const canDelete = hasRole('super_admin', 'admin')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminApi.listContacts({ page, limit: 15, q: q.trim(), status: statusFilter })
      setItems(res.items)
      setPagination(res.pagination)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, q, statusFilter])

  useEffect(() => {
    load()
  }, [load])

  const handleStatusChange = async (contact, nextStatus) => {
    try {
      const updated = await adminApi.updateContactStatus(contact.id, nextStatus)
      setItems((prev) => prev.map((c) => (c.id === contact.id ? { ...c, status: updated.status } : c)))
      if (selected?.id === contact.id) setSelected((s) => ({ ...s, status: updated.status }))
      notify('success', `Đã cập nhật trạng thái liên hệ của ${contact.name}`)
    } catch (err) {
      notify('error', err.message)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await adminApi.deleteContact(deleteTarget.id)
      notify('success', 'Đã xóa yêu cầu liên hệ')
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
          <h2>Quản lý Liên hệ & Tư vấn</h2>
          <p>Tiếp nhận và theo dõi tiến độ phản hồi khách hàng từ trang Liên hệ</p>
        </div>
      </div>

      <div className="adm-toolbar">
        <input
          className="adm-input"
          placeholder="Tìm theo tên, SĐT, email, nội dung..."
          value={q}
          onChange={(e) => {
            setPage(1)
            setQ(e.target.value)
          }}
        />
        <select
          className="adm-select"
          value={statusFilter}
          onChange={(e) => {
            setPage(1)
            setStatusFilter(e.target.value)
          }}
        >
          <option value="">Tất cả trạng thái</option>
          {CONTACT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="adm-panel">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState message="Chưa có yêu cầu liên hệ nào." />
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Khách hàng</th>
                    <th>Chủ đề</th>
                    <th>Nội dung</th>
                    <th>Trạng thái</th>
                    <th>Ngày gửi</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>
                          {c.phone}
                          {c.email ? ` · ${c.email}` : ''}
                        </div>
                      </td>
                      <td>{c.topic}</td>
                      <td style={{ maxWidth: 320 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.message}
                        </div>
                      </td>
                      <td>
                        <select
                          className="adm-select"
                          style={{ width: 'auto', padding: '4px 8px', fontSize: 12.5 }}
                          value={c.status}
                          onChange={(e) => handleStatusChange(c, e.target.value)}
                        >
                          {CONTACT_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDateTime(c.createdAt)}</td>
                      <td>
                        <div className="adm-actions">
                          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setSelected(c)}>
                            Xem
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                              onClick={() => setDeleteTarget(c)}
                            >
                              Xóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {selected && (
        <Modal title={`Liên hệ từ ${selected.name}`} onClose={() => setSelected(null)} size="sm">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <small style={{ color: 'var(--adm-text-muted)' }}>Số điện thoại:</small> <strong>{selected.phone}</strong>
            </div>
            {selected.email && (
              <div>
                <small style={{ color: 'var(--adm-text-muted)' }}>Email:</small> <strong>{selected.email}</strong>
              </div>
            )}
            <div>
              <small style={{ color: 'var(--adm-text-muted)' }}>Chủ đề:</small> <strong>{selected.topic}</strong>
            </div>
            <div>
              <small style={{ color: 'var(--adm-text-muted)' }}>Nội dung:</small>
              <p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{selected.message}</p>
            </div>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Xóa yêu cầu liên hệ"
          message={`Bạn có chắc muốn xóa liên hệ của "${deleteTarget.name}"?`}
          confirmLabel="Xóa"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
