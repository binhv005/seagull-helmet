import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import { ConfirmModal, EmptyState, ErrorState, LoadingState, Modal, Pagination } from '../components/AdminUI'

const todayIso = () => new Date().toISOString().slice(0, 10)

const blankForm = () => ({
  id: '',
  cover: '',
  date: todayIso(),
  helmetsText: '',
  featured: false,
  spotlight: false,
  tagVi: 'Cẩm nang',
  tagEn: 'Guide',
  titleVi: '',
  titleEn: '',
  excerptVi: '',
  excerptEn: '',
  bodyVi: '',
  bodyEn: '',
  sortOrder: 0,
})

export default function AdminNews() {
  const { hasRole, notify } = useAdminAuth()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalMode, setModalMode] = useState(null)
  const [form, setForm] = useState(blankForm)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const canWrite = hasRole('super_admin', 'admin')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminApi.listNews({ page, limit: 12, q: q.trim() })
      setItems(res.items)
      setPagination(res.pagination)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, q])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setForm(blankForm())
    setModalMode('create')
  }

  const openEdit = (n) => {
    setForm({
      id: n.id,
      cover: n.cover || '',
      date: n.date,
      helmetsText: (n.helmets || []).join('\n'),
      featured: Boolean(n.featured),
      spotlight: Boolean(n.spotlight),
      tagVi: n.tag.vi,
      tagEn: n.tag.en,
      titleVi: n.title.vi,
      titleEn: n.title.en,
      excerptVi: n.excerpt.vi,
      excerptEn: n.excerpt.en,
      bodyVi: (n.body?.vi || []).join('\n\n'),
      bodyEn: (n.body?.en || []).join('\n\n'),
      sortOrder: n.sortOrder ?? 0,
    })
    setModalMode('edit')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const payload = {
        cover: form.cover.trim() || null,
        date: form.date.trim(),
        helmets: form.helmetsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        featured: Boolean(form.featured),
        spotlight: Boolean(form.spotlight),
        tag: { vi: form.tagVi.trim(), en: form.tagEn.trim() },
        title: { vi: form.titleVi.trim(), en: form.titleEn.trim() },
        excerpt: { vi: form.excerptVi.trim(), en: form.excerptEn.trim() },
        body: {
          vi: form.bodyVi
            .split(/\n+/)
            .map((s) => s.trim())
            .filter(Boolean),
          en: form.bodyEn
            .split(/\n+/)
            .map((s) => s.trim())
            .filter(Boolean),
        },
        sortOrder: Number(form.sortOrder) || 0,
      }
      if (modalMode === 'create') {
        await adminApi.createNews({ id: form.id.trim(), ...payload })
        notify('success', 'Đã đăng bài viết mới')
      } else {
        await adminApi.updateNews(form.id, payload)
        notify('success', 'Đã cập nhật bài viết')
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
      await adminApi.deleteNews(deleteTarget.id)
      notify('success', `Đã xóa bài viết "${deleteTarget.title.vi}"`)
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
          <h2>Quản lý Tin tức & Cẩm nang</h2>
          <p>Quản lý bài viết tin tức, hướng dẫn chọn mũ và câu chuyện thương hiệu</p>
        </div>
        {canWrite && (
          <button type="button" className="adm-btn adm-btn--primary" onClick={openCreate}>
            + Viết bài mới
          </button>
        )}
      </div>

      <div className="adm-toolbar">
        <input
          className="adm-input"
          placeholder="Tìm theo tiêu đề hoặc slug..."
          value={q}
          onChange={(e) => {
            setPage(1)
            setQ(e.target.value)
          }}
        />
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
                    <th>Tiêu đề</th>
                    <th>Chủ đề</th>
                    <th>Ngày đăng</th>
                    <th>Hiển thị</th>
                    {canWrite && <th>Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map((n) => (
                    <tr key={n.id}>
                      <td>
                        <strong>{n.title.vi}</strong>
                        <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>
                          <code>{n.id}</code>
                        </div>
                      </td>
                      <td>
                        <span className="adm-badge adm-badge--neutral">{n.tag.vi}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{n.date}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {n.featured && <span className="adm-badge adm-badge--info">Featured</span>}
                          {n.spotlight && <span className="adm-badge adm-badge--warn">Spotlight</span>}
                        </div>
                      </td>
                      {canWrite && (
                        <td>
                          <div className="adm-actions">
                            <button type="button" className="adm-btn adm-btn--sm" onClick={() => openEdit(n)}>
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="adm-btn adm-btn--sm adm-btn--ghost-danger"
                              onClick={() => setDeleteTarget(n)}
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
          title={modalMode === 'create' ? 'Tạo bài viết mới' : `Chỉnh sửa bài viết`}
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={handleSubmit} className="adm-form-grid">
            <div className="adm-field">
              <label>Slug bài viết *</label>
              <input
                className="adm-input"
                required
                disabled={modalMode === 'edit'}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                placeholder="vd: huong-dan-chon-size-mu"
              />
            </div>
            <div className="adm-field">
              <label>Ngày đăng (YYYY-MM-DD) *</label>
              <input
                className="adm-input"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tag (VI) *</label>
              <input
                className="adm-input"
                required
                value={form.tagVi}
                onChange={(e) => setForm({ ...form, tagVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tag (EN) *</label>
              <input
                className="adm-input"
                required
                value={form.tagEn}
                onChange={(e) => setForm({ ...form, tagEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tiêu đề (VI) *</label>
              <input
                className="adm-input"
                required
                value={form.titleVi}
                onChange={(e) => setForm({ ...form, titleVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tiêu đề (EN) *</label>
              <input
                className="adm-input"
                required
                value={form.titleEn}
                onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tóm tắt (VI) *</label>
              <textarea
                className="adm-textarea"
                required
                value={form.excerptVi}
                onChange={(e) => setForm({ ...form, excerptVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tóm tắt (EN) *</label>
              <textarea
                className="adm-textarea"
                required
                value={form.excerptEn}
                onChange={(e) => setForm({ ...form, excerptEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Nội dung (VI, mỗi đoạn 1 dòng) *</label>
              <textarea
                className="adm-textarea"
                style={{ minHeight: 120 }}
                required
                value={form.bodyVi}
                onChange={(e) => setForm({ ...form, bodyVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Nội dung (EN, mỗi đoạn 1 dòng) *</label>
              <textarea
                className="adm-textarea"
                style={{ minHeight: 120 }}
                required
                value={form.bodyEn}
                onChange={(e) => setForm({ ...form, bodyEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Ảnh bìa (URL, không bắt buộc)</label>
              <input
                className="adm-input"
                value={form.cover}
                onChange={(e) => setForm({ ...form, cover: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Tùy chọn hiển thị</label>
              <div className="adm-check-group" style={{ paddingTop: 6 }}>
                <label className="adm-check">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="adm-check">
                  <input
                    type="checkbox"
                    checked={form.spotlight}
                    onChange={(e) => setForm({ ...form, spotlight: e.target.checked })}
                  />
                  Spotlight
                </label>
              </div>
            </div>
            <div className="adm-field adm-field--full">
              <label>Ảnh mũ minh họa (mỗi dòng 1 URL)</label>
              <textarea
                className="adm-textarea"
                value={form.helmetsText}
                onChange={(e) => setForm({ ...form, helmetsText: e.target.value })}
              />
            </div>
            <div className="adm-field--full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setModalMode(null)} disabled={busy}>
                Hủy
              </button>
              <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
                {busy ? 'Đang lưu...' : 'Lưu bài viết'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Xóa bài viết"
          message={`Bạn có chắc muốn xóa bài viết "${deleteTarget.title.vi}"?`}
          confirmLabel="Xóa"
          busy={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
