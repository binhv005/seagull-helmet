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
  formatVnd,
} from '../components/AdminUI'

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const COLOR_FAMILIES = ['black', 'white', 'silver', 'blue', 'green', 'red', 'pink', 'yellow', 'brown']

const blankVariant = () => ({ id: '', image: '', colorVi: '', colorEn: '', colorFamily: 'black' })

const createBlankForm = (defaultCat = '') => ({
  id: '',
  sku: '',
  category: defaultCat,
  price: 0,
  badge: '',
  featured: false,
  sizes: ['M', 'L', 'XL'],
  nameVi: '',
  nameEn: '',
  shortVi: '',
  shortEn: '',
  descVi: '',
  descEn: '',
  specsVi: '',
  specsEn: '',
  sortOrder: 0,
  variants: [blankVariant()],
})

export default function AdminProducts() {
  const { hasRole, notify } = useAdminAuth()
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalMode, setModalMode] = useState(null)
  const [form, setForm] = useState(() => createBlankForm())
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const canWrite = hasRole('super_admin', 'admin')

  useEffect(() => {
    adminApi
      .listCategories()
      .then((cats) => setCategories(cats || []))
      .catch(() => {})
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminApi.listProducts({ page, limit: 12, q: q.trim(), category: catFilter })
      setItems(res.items)
      setPagination(res.pagination)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, q, catFilter])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setForm(createBlankForm(categories[0]?.id || 'full-face'))
    setModalMode('create')
  }

  const openEdit = (p) => {
    setForm({
      id: p.id,
      sku: p.sku,
      category: p.category,
      price: p.price,
      badge: p.badge || '',
      featured: Boolean(p.featured),
      sizes: p.sizes || [],
      nameVi: p.name.vi,
      nameEn: p.name.en,
      shortVi: p.short.vi,
      shortEn: p.short.en,
      descVi: p.desc.vi,
      descEn: p.desc.en,
      specsVi: (p.specs?.vi || []).join('\n'),
      specsEn: (p.specs?.en || []).join('\n'),
      sortOrder: p.sortOrder ?? 0,
      variants: (p.variants || []).map((v) => ({
        id: v.id,
        image: v.image,
        colorVi: v.color.vi,
        colorEn: v.color.en,
        colorFamily: v.colorFamily,
      })),
    })
    setModalMode('edit')
  }

  const toggleSize = (size) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.includes(size) ? prev.sizes.filter((s) => s !== size) : [...prev.sizes, size],
    }))
  }

  const updateVariant = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, [field]: value } : v)),
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const payload = {
        sku: form.sku.trim(),
        category: form.category,
        price: Number(form.price),
        badge: form.badge ? form.badge : null,
        featured: Boolean(form.featured),
        sizes: form.sizes,
        name: { vi: form.nameVi.trim(), en: form.nameEn.trim() },
        short: { vi: form.shortVi.trim(), en: form.shortEn.trim() },
        desc: { vi: form.descVi.trim(), en: form.descEn.trim() },
        specs: {
          vi: form.specsVi
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          en: form.specsEn
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        sortOrder: Number(form.sortOrder) || 0,
        variants: form.variants.map((v) => ({
          id: v.id.trim(),
          image: v.image.trim(),
          color: { vi: v.colorVi.trim(), en: v.colorEn.trim() },
          colorFamily: v.colorFamily,
        })),
      }
      if (modalMode === 'create') {
        await adminApi.createProduct({ id: form.id.trim(), ...payload })
        notify('success', 'Đã tạo sản phẩm mới')
      } else {
        await adminApi.updateProduct(form.id, payload)
        notify('success', 'Đã cập nhật sản phẩm')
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
      await adminApi.deleteProduct(deleteTarget.id)
      notify('success', `Đã xóa sản phẩm "${deleteTarget.name.vi}"`)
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
          <h2>Quản lý Sản phẩm</h2>
          <p>Quản lý toàn bộ danh mục mũ bảo hiểm, giá bán, biến thể màu và thông số kỹ thuật</p>
        </div>
        {canWrite && (
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreate}>
            + Thêm sản phẩm
          </button>
        )}
      </div>

      <div className="adm-toolbar">
        <input
          className="adm-input"
          placeholder="Tìm theo tên, SKU, mã sản phẩm..."
          value={q}
          onChange={(e) => {
            setPage(1)
            setQ(e.target.value)
          }}
        />
        <select
          className="adm-select"
          value={catFilter}
          onChange={(e) => {
            setPage(1)
            setCatFilter(e.target.value)
          }}
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name.vi}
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
          <EmptyState />
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Ảnh</th>
                    <th>Sản phẩm</th>
                    <th>Danh mục</th>
                    <th>Giá bán</th>
                    <th>Biến thể</th>
                    <th>Nhãn</th>
                    {canWrite && <th>Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id}>
                      <td>
                        {p.variants?.[0]?.image && (
                          <img className="adm-thumb" src={mediaUrl(p.variants[0].image)} alt={p.name.vi} />
                        )}
                      </td>
                      <td>
                        <strong>{p.name.vi}</strong>
                        <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>
                          {p.sku} · <code>{p.id}</code>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td>
                        <strong>{formatVnd(p.price)}</strong>
                      </td>
                      <td>
                        {p.variants?.length || 0} màu · {p.sizes?.length || 0} size
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {p.badge && <span className="adm-badge adm-badge--warn">{p.badge.toUpperCase()}</span>}
                          {p.featured && <span className="adm-badge adm-badge--info">Nổi bật</span>}
                        </div>
                      </td>
                      {canWrite && (
                        <td>
                          <div className="adm-actions">
                            <button type="button" className="adm-btn adm-btn--sm" onClick={() => openEdit(p)}>
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                              onClick={() => setDeleteTarget(p)}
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
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {modalMode && (
        <Modal
          title={modalMode === 'create' ? 'Thêm sản phẩm mới' : `Chỉnh sửa: ${form.nameVi}`}
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleSubmit} className="adm-form-grid">
            <div className="adm-field">
              <label>Mã sản phẩm (slug) *</label>
              <input
                className="adm-input"
                required
                disabled={modalMode === 'edit'}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                placeholder="vd: tw-900-classic"
              />
            </div>
            <div className="adm-field">
              <label>Mã SKU *</label>
              <input
                className="adm-input"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Danh mục *</label>
              <select
                className="adm-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.vi}
                  </option>
                ))}
              </select>
            </div>
            <div className="adm-field">
              <label>Giá bán (VNĐ) *</label>
              <input
                className="adm-input"
                type="number"
                min="0"
                step="1000"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Nhãn hiển thị</label>
              <select
                className="adm-select"
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
              >
                <option value="">Không có</option>
                <option value="new">NEW</option>
                <option value="hot">HOT</option>
              </select>
            </div>
            <div className="adm-field">
              <label>Thứ tự & Nổi bật</label>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <input
                  className="adm-input"
                  type="number"
                  min="0"
                  style={{ width: 90 }}
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                />
                <label className="adm-check">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  Sản phẩm nổi bật
                </label>
              </div>
            </div>

            <div className="adm-field">
              <label>Tên sản phẩm (VI) *</label>
              <input
                className="adm-input"
                required
                value={form.nameVi}
                onChange={(e) => setForm({ ...form, nameVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tên sản phẩm (EN) *</label>
              <input
                className="adm-input"
                required
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Mô tả ngắn (VI) *</label>
              <input
                className="adm-input"
                required
                value={form.shortVi}
                onChange={(e) => setForm({ ...form, shortVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Mô tả ngắn (EN) *</label>
              <input
                className="adm-input"
                required
                value={form.shortEn}
                onChange={(e) => setForm({ ...form, shortEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Mô tả chi tiết (VI) *</label>
              <textarea
                className="adm-textarea"
                required
                value={form.descVi}
                onChange={(e) => setForm({ ...form, descVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Mô tả chi tiết (EN) *</label>
              <textarea
                className="adm-textarea"
                required
                value={form.descEn}
                onChange={(e) => setForm({ ...form, descEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Thông số kỹ thuật (VI, mỗi dòng 1 mục)</label>
              <textarea
                className="adm-textarea"
                value={form.specsVi}
                onChange={(e) => setForm({ ...form, specsVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Thông số kỹ thuật (EN, mỗi dòng 1 mục)</label>
              <textarea
                className="adm-textarea"
                value={form.specsEn}
                onChange={(e) => setForm({ ...form, specsEn: e.target.value })}
              />
            </div>

            <div className="adm-field adm-field--full">
              <label>Kích cỡ hỗ trợ</label>
              <div className="adm-check-group">
                {ALL_SIZES.map((s) => (
                  <label key={s} className="adm-check">
                    <input type="checkbox" checked={form.sizes.includes(s)} onChange={() => toggleSize(s)} />
                    {s}
                  </label>
                ))}
              </div>
            </div>

            <div className="adm-field adm-field--full">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label>Biến thể màu sắc *</label>
                <button
                  type="button"
                  className="adm-btn adm-btn--sm"
                  onClick={() => setForm((p) => ({ ...p, variants: [...p.variants, blankVariant()] }))}
                >
                  + Thêm màu
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
                {form.variants.map((v, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr 1fr auto',
                      gap: 8,
                      padding: 10,
                      border: '1px solid var(--adm-border)',
                      borderRadius: 8,
                    }}
                  >
                    <input
                      className="adm-input"
                      required
                      placeholder="Mã màu (vd: matte-black)"
                      value={v.id}
                      onChange={(e) => updateVariant(idx, 'id', e.target.value)}
                    />
                    <input
                      className="adm-input"
                      required
                      placeholder="Tên màu VI"
                      value={v.colorVi}
                      onChange={(e) => updateVariant(idx, 'colorVi', e.target.value)}
                    />
                    <input
                      className="adm-input"
                      required
                      placeholder="Tên màu EN"
                      value={v.colorEn}
                      onChange={(e) => updateVariant(idx, 'colorEn', e.target.value)}
                    />
                    <select
                      className="adm-select"
                      value={v.colorFamily}
                      onChange={(e) => updateVariant(idx, 'colorFamily', e.target.value)}
                    >
                      {COLOR_FAMILIES.map((cf) => (
                        <option key={cf} value={cf}>
                          {cf}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                      disabled={form.variants.length <= 1}
                      onClick={() =>
                        setForm((p) => ({ ...p, variants: p.variants.filter((_, i) => i !== idx) }))
                      }
                    >
                      ✕
                    </button>
                    <input
                      className="adm-input"
                      required
                      style={{ gridColumn: '1 / -1' }}
                      placeholder="URL ảnh biến thể (Cloudinary hoặc /images/products/...)"
                      value={v.image}
                      onChange={(e) => updateVariant(idx, 'image', e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="adm-field--full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setModalMode(null)} disabled={busy}>
                Hủy
              </button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
                {busy ? 'Đang lưu...' : 'Lưu sản phẩm'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Xóa sản phẩm"
          message={`Bạn có chắc muốn xóa sản phẩm "${deleteTarget.name.vi}" (${deleteTarget.sku})?`}
          confirmLabel="Xóa sản phẩm"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
