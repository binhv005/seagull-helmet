export const formatVnd = (n = 0) => `${Number(n || 0).toLocaleString('vi-VN')} ₫`

export const formatDateTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const STATUS_LABELS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
  new: 'Mới',
  in_progress: 'Đang xử lý',
  resolved: 'Đã xử lý',
  super_admin: 'Super Admin',
  admin: 'Admin',
  staff: 'Nhân viên',
  active: 'Hoạt động',
  locked: 'Đã khóa',
}

export function StatusBadge({ status, label }) {
  const text = label || STATUS_LABELS[status] || status
  return <span className={`adm-badge adm-badge--${status}`}>{text}</span>
}

export function LoadingState({ message = 'Đang tải dữ liệu...' }) {
  return <div className="adm-state">{message}</div>
}

export function EmptyState({ message = 'Chưa có dữ liệu phù hợp.' }) {
  return <div className="adm-state">{message}</div>
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="adm-state adm-state--error">
      <p>{message || 'Đã xảy ra lỗi khi tải dữ liệu.'}</p>
      {onRetry && (
        <button type="button" className="adm-btn adm-btn--sm" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  )
}

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null
  const { page, totalPages, total } = pagination
  return (
    <div className="adm-pagination">
      <span>
        Trang <strong>{page}</strong> / {totalPages} ({total} bản ghi)
      </span>
      <div className="adm-pagination__btns">
        <button
          type="button"
          className="adm-btn adm-btn--sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ← Trước
        </button>
        <button
          type="button"
          className="adm-btn adm-btn--sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Sau →
        </button>
      </div>
    </div>
  )
}

export function Modal({ title, onClose, children, footer, size = 'md' }) {
  return (
    <div className="adm-modal-backdrop" onClick={onClose}>
      <div className={`adm-modal ${size === 'sm' ? 'adm-modal--sm' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="adm-modal__head">
          <h3>{title}</h3>
          <button type="button" className="adm-btn adm-btn--sm" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        <div className="adm-modal__body">{children}</div>
        {footer && <div className="adm-modal__foot">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmModal({ title, message, confirmLabel = 'Xác nhận', danger = true, busy = false, onCancel, onConfirm }) {
  return (
    <Modal
      title={title}
      size="sm"
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="adm-btn" onClick={onCancel} disabled={busy}>
            Hủy
          </button>
          <button
            type="button"
            className={`adm-btn ${danger ? 'adm-btn--danger' : 'adm-btn--primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Đang xử lý...' : confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ margin: 0 }}>{message}</p>
    </Modal>
  )
}
