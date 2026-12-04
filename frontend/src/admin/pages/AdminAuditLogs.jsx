import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { EmptyState, ErrorState, LoadingState, Pagination, formatDateTime } from '../components/AdminUI'

const RESOURCES = ['auth', 'orders', 'products', 'categories', 'collections', 'news', 'contacts', 'store_settings', 'admin_users']
const ACTIONS = ['LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'UPDATE_STATUS', 'DELETE', 'CHANGE_PASSWORD', 'RESET_PASSWORD']

export default function AdminAuditLogs() {
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [resource, setResource] = useState('')
  const [action, setAction] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminApi.listAuditLogs({ page, limit: 20, q: q.trim(), resource, action })
      setItems(res.items)
      setPagination(res.pagination)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, q, resource, action])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Nhật ký Hoạt động (Audit Logs)</h2>
          <p>Theo dõi toàn bộ thao tác đăng nhập, tạo, sửa, xóa và thay đổi trạng thái trong hệ thống</p>
        </div>
      </div>

      <div className="adm-toolbar">
        <input
          className="adm-input"
          placeholder="Tìm theo tài khoản, nội dung, mã đối tượng..."
          value={q}
          onChange={(e) => {
            setPage(1)
            setQ(e.target.value)
          }}
        />
        <select
          className="adm-select"
          value={resource}
          onChange={(e) => {
            setPage(1)
            setResource(e.target.value)
          }}
        >
          <option value="">Tất cả đối tượng</option>
          {RESOURCES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          className="adm-select"
          value={action}
          onChange={(e) => {
            setPage(1)
            setAction(e.target.value)
          }}
        >
          <option value="">Tất cả hành động</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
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
          <EmptyState message="Chưa có nhật ký hoạt động phù hợp." />
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Người thực hiện</th>
                    <th>Hành động</th>
                    <th>Đối tượng</th>
                    <th>Chi tiết</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((l) => (
                    <tr key={l.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDateTime(l.createdAt)}</td>
                      <td>
                        <strong>{l.actorUsername}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--adm-text-muted)' }}>{l.actorRole}</div>
                      </td>
                      <td>
                        <span className="adm-badge adm-badge--neutral">{l.action}</span>
                      </td>
                      <td>
                        <code>{l.resource}</code>
                        {l.resourceId && (
                          <div style={{ fontSize: 11.5, color: 'var(--adm-text-muted)' }}>{l.resourceId}</div>
                        )}
                      </td>
                      <td>{l.summary}</td>
                      <td style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>{l.ip || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  )
}
