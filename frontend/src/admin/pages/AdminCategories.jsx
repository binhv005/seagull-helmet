import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import { mediaUrl } from '../../utils/media'
import { ConfirmModal, EmptyState, ErrorState, LoadingState, Modal, formatVnd } from '../components/AdminUI'

const EMPTY_FORM = { id: '', nameVi: '', nameEn: '', image: '', sortOrder: 0 }

export default function AdminCategories() {
  const { hasRole, notify } = useAdminAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalMode, setModalMode] = useState(null) // 'create' | 'edit'
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const canWrite = hasRole('super_admin', 'admin')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.listCategories()
      setItems(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, sortOrder: items.length })
    setModalMode('create')
  }

  const openEdit = (cat) => {
    setForm({
      id: cat.id,
      nameVi: cat.name.vi,
      nameEn: cat.name.en,
      image: cat.image,
      sortOrder: cat.sortOrder ?? 0,
    })
    setModalMode('edit')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const payload = {
        name: { vi: form.nameVi.trim(), en: form.nameEn.trim() },
        image: form.image.trim(),
        sortOrder: Number(form.sortOrder) || 0,
      }
      if (modalMode === 'create') {
        await adminApi.createCategory({ id: form.id.trim(), ...payload })
        notify('success', 'Đã tạo danh mục mới')
      } else {
        await adminApi.updateCategory(form.id, payload)
        notify('success', 'Đã cập nhật danh mục')
      }
      setModalMode(null)
      load()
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
      await adminApi.deleteCategory(deleteTarget.id)
      notify('success', `Đã xóa danh mục "${deleteTarget.name.vi}"`)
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
          <h2>Quản lý Danh mục</h2>
          <p>Các dòng mũ bảo hiểm hiển thị trên trang chủ và bộ lọc sản phẩm</p>
        </div>
        {canWrite && (
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreate}>
            + Thêm danh mục
          </button>
        )}
      </div>

      <div className="adm-panel">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Ảnh</th>
                  <th>Mã (slug)</th>
                  <th>Tên danh mục (VI / EN)</th>
                  <th>Số SP</th>
                  <th>Số màu</th>
                  <th>Giá từ</th>
                  <th>Thứ tự</th>
                  {canWrite && <th>Thao tác</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <img className="adm-thumb" src={mediaUrl(c.image)} alt={c.name.vi} />
                    </td>
                    <td>
                      <code>{c.id}</code>
                    </td>
                    <td>
                      <strong>{c.name.vi}</strong>
                      <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>{c.name.en}</div>
                    </td>
                    <td>{c.productCount}</td>
                    <td>{c.colorCount}</td>
                    <td>{c.minPrice ? formatVnd(c.minPrice) : '—'}</td>
                    <td>{c.sortOrder}</td>
                    {canWrite && (
                      <td>
                        <div className="adm-actions">
                          <button type="button" className="adm-btn adm-btn--sm" onClick={() => openEdit(c)}>
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                            onClick={() => setDeleteTarget(c)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalMode && (
        <Modal
          title={modalMode === 'create' ? 'Thêm danh mục mới' : `Chỉnh sửa danh mục (${form.id})`}
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleSubmit} className="adm-form-grid">
            <div className="adm-field">
              <label>Mã danh mục (slug) *</label>
              <input
                className="adm-input"
                required
                disabled={modalMode === 'edit'}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                placeholder="vd: half-face"
              />
            </div>
            <div className="adm-field">
              <label>Thứ tự hiển thị</label>
              <input
                className="adm-input"
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tên Tiếng Việt *</label>
              <input
                className="adm-input"
                required
                value={form.nameVi}
                onChange={(e) => setForm({ ...form, nameVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tên Tiếng Anh *</label>
              <input
                className="adm-input"
                required
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              />
            </div>
            <div className="adm-field adm-field--full">
              <label>Đường dẫn ảnh đại diện (URL Cloudinary hoặc /images/...) *</label>
              <input
                className="adm-input"
                required
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              />
            </div>
            <div className="adm-field--full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setModalMode(null)} disabled={busy}>
                Hủy
              </button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
                {busy ? 'Đang lưu...' : 'Lưu danh mục'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Xóa danh mục"
          message={`Bạn có chắc muốn xóa danh mục "${deleteTarget.name.vi}"? (Chỉ xóa được khi không còn sản phẩm nào thuộc danh mục này.)`}
          confirmLabel="Xóa"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
