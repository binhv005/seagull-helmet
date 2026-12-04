import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import { mediaUrl } from '../../utils/media'
import { ConfirmModal, EmptyState, ErrorState, LoadingState, Modal } from '../components/AdminUI'

const blankForm = (defaultProduct = '') => ({
  id: '',
  product: defaultProduct,
  cover: '',
  name: '',
  line: '',
  taglineVi: '',
  taglineEn: '',
  storyVi: '',
  storyEn: '',
  forWhoVi: '',
  forWhoEn: '',
  galleryText: '',
  sortOrder: 0,
})

export default function AdminCollections() {
  const { hasRole, notify } = useAdminAuth()
  const [items, setItems] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalMode, setModalMode] = useState(null)
  const [form, setForm] = useState(() => blankForm())
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const canWrite = hasRole('super_admin', 'admin')

  useEffect(() => {
    adminApi
      .listProducts({ page: 1, limit: 100 })
      .then((res) => setProducts(res.items || []))
      .catch(() => {})
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.listCollections()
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
    setForm({ ...blankForm(products[0]?.id || ''), sortOrder: items.length })
    setModalMode('create')
  }

  const openEdit = (col) => {
    setForm({
      id: col.id,
      product: col.product,
      cover: col.cover,
      name: col.name,
      line: col.line,
      taglineVi: col.tagline.vi,
      taglineEn: col.tagline.en,
      storyVi: col.story.vi,
      storyEn: col.story.en,
      forWhoVi: col.forWho.vi,
      forWhoEn: col.forWho.en,
      galleryText: (col.gallery || []).map((g) => `${g.kind}|${g.src}`).join('\n'),
      sortOrder: col.sortOrder ?? 0,
    })
    setModalMode('edit')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const gallery = form.galleryText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [first, ...rest] = line.split('|')
          if (rest.length > 0 && (first === 'photo' || first === 'cutout')) {
            return { kind: first, src: rest.join('|').trim() }
          }
          return { kind: 'photo', src: line }
        })

      const payload = {
        product: form.product,
        cover: form.cover.trim(),
        name: form.name.trim(),
        line: form.line.trim(),
        tagline: { vi: form.taglineVi.trim(), en: form.taglineEn.trim() },
        story: { vi: form.storyVi.trim(), en: form.storyEn.trim() },
        forWho: { vi: form.forWhoVi.trim(), en: form.forWhoEn.trim() },
        gallery,
        sortOrder: Number(form.sortOrder) || 0,
      }
      if (modalMode === 'create') {
        await adminApi.createCollection({ id: form.id.trim(), ...payload })
        notify('success', 'Đã tạo bộ sưu tập Lookbook')
      } else {
        await adminApi.updateCollection(form.id, payload)
        notify('success', 'Đã cập nhật bộ sưu tập Lookbook')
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
      await adminApi.deleteCollection(deleteTarget.id)
      notify('success', `Đã xóa bộ sưu tập "${deleteTarget.name}"`)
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
          <h2>Quản lý Lookbook</h2>
          <p>Quản lý các chiến dịch bộ sưu tập và sản phẩm đại diện</p>
        </div>
        {canWrite && (
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreate}>
            + Thêm bộ sưu tập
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
                  <th>Ảnh bìa</th>
                  <th>Bộ sưu tập</th>
                  <th>Sản phẩm đại diện</th>
                  <th>Gallery</th>
                  <th>Thứ tự</th>
                  {canWrite && <th>Thao tác</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((col) => (
                  <tr key={col.id}>
                    <td>
                      <img className="adm-thumb" src={mediaUrl(col.cover)} alt={col.name} />
                    </td>
                    <td>
                      <strong>{col.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>
                        {col.line} · <code>{col.id}</code>
                      </div>
                    </td>
                    <td>
                      <code>{col.product}</code>
                    </td>
                    <td>{col.gallery?.length || 0} ảnh</td>
                    <td>{col.sortOrder}</td>
                    {canWrite && (
                      <td>
                        <div className="adm-actions">
                          <button type="button" className="adm-btn adm-btn--sm" onClick={() => openEdit(col)}>
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                            onClick={() => setDeleteTarget(col)}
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
          title={modalMode === 'create' ? 'Thêm bộ sưu tập mới' : `Chỉnh sửa: ${form.name}`}
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleSubmit} className="adm-form-grid">
            <div className="adm-field">
              <label>Mã bộ sưu tập (slug) *</label>
              <input
                className="adm-input"
                required
                disabled={modalMode === 'edit'}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Sản phẩm đại diện *</label>
              <select
                className="adm-select"
                value={form.product}
                onChange={(e) => setForm({ ...form, product: e.target.value })}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name.vi} ({p.id})
                  </option>
                ))}
              </select>
            </div>
            <div className="adm-field">
              <label>Tên bộ sưu tập *</label>
              <input
                className="adm-input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Dòng sản phẩm (Line) *</label>
              <input
                className="adm-input"
                required
                value={form.line}
                onChange={(e) => setForm({ ...form, line: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Ảnh bìa (URL) *</label>
              <input
                className="adm-input"
                required
                value={form.cover}
                onChange={(e) => setForm({ ...form, cover: e.target.value })}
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
              <label>Tagline (VI) *</label>
              <input
                className="adm-input"
                required
                value={form.taglineVi}
                onChange={(e) => setForm({ ...form, taglineVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tagline (EN) *</label>
              <input
                className="adm-input"
                required
                value={form.taglineEn}
                onChange={(e) => setForm({ ...form, taglineEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Câu chuyện (VI) *</label>
              <textarea
                className="adm-textarea"
                required
                value={form.storyVi}
                onChange={(e) => setForm({ ...form, storyVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Câu chuyện (EN) *</label>
              <textarea
                className="adm-textarea"
                required
                value={form.storyEn}
                onChange={(e) => setForm({ ...form, storyEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Dành cho ai (VI) *</label>
              <input
                className="adm-input"
                required
                value={form.forWhoVi}
                onChange={(e) => setForm({ ...form, forWhoVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Dành cho ai (EN) *</label>
              <input
                className="adm-input"
                required
                value={form.forWhoEn}
                onChange={(e) => setForm({ ...form, forWhoEn: e.target.value })}
              />
            </div>
            <div className="adm-field adm-field--full">
              <label>Gallery (mỗi dòng: photo|url hoặc cutout|url)</label>
              <textarea
                className="adm-textarea"
                value={form.galleryText}
                onChange={(e) => setForm({ ...form, galleryText: e.target.value })}
                placeholder="photo|/images/lifestyle/..."
              />
            </div>
            <div className="adm-field--full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setModalMode(null)} disabled={busy}>
                Hủy
              </button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
                {busy ? 'Đang lưu...' : 'Lưu bộ sưu tập'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Xóa bộ sưu tập"
          message={`Bạn có chắc muốn xóa bộ sưu tập "${deleteTarget.name}"?`}
          confirmLabel="Xóa"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
