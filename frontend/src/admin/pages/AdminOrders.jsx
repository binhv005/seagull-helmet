import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import { mediaUrl } from '../../utils/media'
import {
  ConfirmModal,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Pagination,
  StatusBadge,
  formatDateTime,
  formatVnd,
} from '../components/AdminUI'

const ORDER_STATUSES = [
  { value: 'pending', label: 'Chờ xác nhận' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'shipping', label: 'Đang giao' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy' },
]

export default function AdminOrders() {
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
      const res = await adminApi.listOrders({ page, limit: 15, q: q.trim(), status: statusFilter })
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

  const handleStatusChange = async (order, nextStatus) => {
    try {
      const updated = await adminApi.updateOrderStatus(order.id, nextStatus)
      setItems((prev) => prev.map((o) => (o.id === order.id ? updated : o)))
      if (selected?.id === order.id) setSelected(updated)
      notify('success', `Đã cập nhật trạng thái đơn ${order.orderCode}`)
    } catch (err) {
      notify('error', err.message)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await adminApi.deleteOrder(deleteTarget.id)
      notify('success', `Đã xóa đơn hàng ${deleteTarget.orderCode}`)
      setDeleteTarget(null)
      if (selected?.id === deleteTarget.id) setSelected(null)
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
          <h2>Quản lý Đơn hàng</h2>
          <p>Theo dõi, xác nhận và cập nhật trạng thái đơn đặt hàng từ khách hàng</p>
        </div>
      </div>

      <div className="adm-toolbar">
        <input
          className="adm-input"
          placeholder="Tìm theo mã đơn, tên, SĐT, địa chỉ..."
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
          {ORDER_STATUSES.map((s) => (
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
          <EmptyState message="Không có đơn hàng nào khớp bộ lọc." />
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Mã đơn</th>
                    <th>Khách hàng</th>
                    <th>SL</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái</th>
                    <th>Thời gian</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.orderCode}</strong>
                      </td>
                      <td>
                        <div>{o.customerName}</div>
                        <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>{o.customerPhone}</div>
                      </td>
                      <td>{o.itemCount}</td>
                      <td>
                        <strong>{formatVnd(o.totalAmount)}</strong>
                      </td>
                      <td>
                        <select
                          className="adm-select"
                          style={{ width: 'auto', padding: '4px 8px', fontSize: 12.5 }}
                          value={o.status}
                          onChange={(e) => handleStatusChange(o, e.target.value)}
                          aria-label={`Trạng thái đơn ${o.orderCode}`}
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDateTime(o.createdAt)}</td>
                      <td>
                        <div className="adm-actions">
                          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setSelected(o)}>
                            Chi tiết
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                              onClick={() => setDeleteTarget(o)}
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
        <Modal title={`Chi tiết đơn hàng ${selected.orderCode}`} onClose={() => setSelected(null)}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Khách hàng</div>
              <strong>{selected.customerName}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Số điện thoại</div>
              <strong>{selected.customerPhone}</strong>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Địa chỉ nhận hàng</div>
              <div>{selected.customerAddress}</div>
            </div>
            {selected.note && (
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Ghi chú</div>
                <div>{selected.note}</div>
              </div>
            )}
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Trạng thái</div>
              <StatusBadge status={selected.status} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>Ngày đặt</div>
              <div>{formatDateTime(selected.createdAt)}</div>
            </div>
          </div>

          <div className="adm-table-wrap" style={{ border: '1px solid var(--adm-border)', borderRadius: 8 }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Màu / Size</th>
                  <th>Đơn giá</th>
                  <th>SL</th>
                  <th>Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {(selected.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {it.variantImage && <img className="adm-thumb" src={mediaUrl(it.variantImage)} alt="" />}
                        <span>{it.productNameVi}</span>
                      </div>
                    </td>
                    <td>
                      {it.variantColorVi}
                      {it.size ? ` · Size ${it.size}` : ''}
                    </td>
                    <td>{formatVnd(it.unitPrice)}</td>
                    <td>{it.quantity}</td>
                    <td>
                      <strong>{formatVnd(it.lineTotal)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ textAlign: 'right', marginTop: 14, fontSize: 16 }}>
            Tổng cộng: <strong>{formatVnd(selected.totalAmount)}</strong>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Xóa đơn hàng"
          message={`Bạn có chắc muốn xóa vĩnh viễn đơn hàng ${deleteTarget.orderCode} của ${deleteTarget.customerName}?`}
          confirmLabel="Xóa đơn"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
