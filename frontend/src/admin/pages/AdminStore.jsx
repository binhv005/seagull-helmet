import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'
import { useAdminAuth } from '../AdminAuthContext'
import { ErrorState, LoadingState } from '../components/AdminUI'

export default function AdminStore() {
  const { hasRole, notify } = useAdminAuth()
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const canWrite = hasRole('super_admin', 'admin')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.getStore()
      setForm({
        name: data.name || '',
        address: data.address || '',
        contactPerson: data.contactPerson || '',
        phone: data.phone || '',
        phoneRaw: data.phoneRaw || '',
        facebook: data.facebook || '',
        zalo: data.zalo || '',
        instagram: data.instagram || '',
        tiktok: data.tiktok || '',
        mapLink: data.mapLink || '',
        mapEmbed: data.mapEmbed || '',
        hoursVi: data.hours?.vi || '',
        hoursEn: data.hours?.en || '',
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await adminApi.updateStore({
        name: form.name.trim(),
        address: form.address.trim(),
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        phoneRaw: form.phoneRaw.trim(),
        facebook: form.facebook.trim(),
        zalo: form.zalo.trim(),
        instagram: form.instagram.trim(),
        tiktok: form.tiktok.trim(),
        mapLink: form.mapLink.trim(),
        mapEmbed: form.mapEmbed.trim(),
        hours: { vi: form.hoursVi.trim(), en: form.hoursEn.trim() },
      })
      notify('success', 'Đã lưu cài đặt cửa hàng thành công')
    } catch (err) {
      notify('error', err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState />
  if (error || !form) return <ErrorState message={error} onRetry={load} />

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Cài đặt Cửa hàng</h2>
          <p>Thông tin showroom, hotline và mạng xã hội hiển thị đồng bộ trên toàn bộ Storefront</p>
        </div>
      </div>

      <div className="adm-panel">
        <div className="adm-panel__body">
          <form onSubmit={handleSubmit} className="adm-form-grid">
            <div className="adm-field">
              <label>Tên thương hiệu *</label>
              <input
                className="adm-input"
                required
                disabled={!canWrite}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Người phụ trách *</label>
              <input
                className="adm-input"
                required
                disabled={!canWrite}
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              />
            </div>
            <div className="adm-field adm-field--full">
              <label>Địa chỉ showroom *</label>
              <input
                className="adm-input"
                required
                disabled={!canWrite}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Số điện thoại hiển thị *</label>
              <input
                className="adm-input"
                required
                disabled={!canWrite}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Số điện thoại gọi (tel:) *</label>
              <input
                className="adm-input"
                required
                disabled={!canWrite}
                value={form.phoneRaw}
                onChange={(e) => setForm({ ...form, phoneRaw: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Giờ mở cửa (VI) *</label>
              <input
                className="adm-input"
                required
                disabled={!canWrite}
                value={form.hoursVi}
                onChange={(e) => setForm({ ...form, hoursVi: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Giờ mở cửa (EN) *</label>
              <input
                className="adm-input"
                required
                disabled={!canWrite}
                value={form.hoursEn}
                onChange={(e) => setForm({ ...form, hoursEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Facebook URL</label>
              <input
                className="adm-input"
                disabled={!canWrite}
                value={form.facebook}
                onChange={(e) => setForm({ ...form, facebook: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Zalo URL</label>
              <input
                className="adm-input"
                disabled={!canWrite}
                value={form.zalo}
                onChange={(e) => setForm({ ...form, zalo: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Instagram URL</label>
              <input
                className="adm-input"
                disabled={!canWrite}
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>TikTok URL</label>
              <input
                className="adm-input"
                disabled={!canWrite}
                value={form.tiktok}
                onChange={(e) => setForm({ ...form, tiktok: e.target.value })}
              />
            </div>
            <div className="adm-field adm-field--full">
              <label>Google Maps Link</label>
              <input
                className="adm-input"
                disabled={!canWrite}
                value={form.mapLink}
                onChange={(e) => setForm({ ...form, mapLink: e.target.value })}
              />
            </div>
            <div className="adm-field adm-field--full">
              <label>Google Maps Embed URL</label>
              <input
                className="adm-input"
                disabled={!canWrite}
                value={form.mapEmbed}
                onChange={(e) => setForm({ ...form, mapEmbed: e.target.value })}
              />
            </div>

            {canWrite && (
              <div className="adm-field--full" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
