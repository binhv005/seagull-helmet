import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../adminApi'
import { EmptyState, ErrorState, LoadingState, StatusBadge, formatDateTime, formatVnd } from '../components/AdminUI'

const ORDER_STATUS_LIST = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled']
const CONTACT_STATUS_LIST = ['new', 'in_progress', 'resolved']

export default function AdminDashboard() {
  const [days, setDays] = useState(14)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminApi.getDashboard(days)
      setData(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [days])

  useEffect(() => {
    load()
  }, [load])

  if (loading && !data) return <LoadingState />
  if (error && !data) return <ErrorState message={error} onRetry={load} />
  if (!data) return null

  const { kpis, orderBreakdown, contactBreakdown, series, recentOrders, recentLogs } = data
  const maxRevenue = Math.max(1, ...series.map((s) => s.revenue))
  const totalOrdersForBar = Math.max(1, kpis.totalOrders)

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Tổng quan hoạt động</h2>
          <p>Dữ liệu thời gian thực từ cơ sở dữ liệu MongoDB của SEAGULL HELMETS</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              className={`adm-btn adm-btn--sm ${days === d ? 'adm-btn--primary' : ''}`}
              onClick={() => setDays(d)}
            >
              {d} ngày
            </button>
          ))}
        </div>
      </div>

      <div className="adm-kpi-grid">
        <div className="adm-kpi">
          <div className="adm-kpi__label">Doanh thu (không tính đơn hủy)</div>
          <div className="adm-kpi__value">{formatVnd(kpis.totalRevenue)}</div>
          <div className="adm-kpi__sub">Hoàn thành: {formatVnd(kpis.completedRevenue)}</div>
        </div>
        <div className="adm-kpi">
          <div className="adm-kpi__label">Tổng đơn hàng</div>
          <div className="adm-kpi__value">{kpis.totalOrders}</div>
          <div className="adm-kpi__sub">Chờ xác nhận: {kpis.pendingOrders}</div>
        </div>
        <div className="adm-kpi">
          <div className="adm-kpi__label">Sản phẩm & Nội dung</div>
          <div className="adm-kpi__value">{kpis.totalProducts} SP</div>
          <div className="adm-kpi__sub">
            {kpis.totalCategories} danh mục · {kpis.totalCollections} lookbook · {kpis.totalNews} tin
          </div>
        </div>
        <div className="adm-kpi">
          <div className="adm-kpi__label">Liên hệ & Quản trị</div>
          <div className="adm-kpi__value">{kpis.newContacts} mới</div>
          <div className="adm-kpi__sub">
            Tổng {kpis.totalContacts} liên hệ · {kpis.activeAdmins}/{kpis.totalAdmins} admin hoạt động
          </div>
        </div>
      </div>

      <div className="adm-grid-2">
        <section className="adm-panel">
          <div className="adm-panel__head">
            <h3>Doanh thu theo ngày ({days} ngày gần nhất)</h3>
          </div>
          <div className="adm-panel__body">
            <div className="adm-chart">
              <div className="adm-chart-bars">
                {series.map((pt) => {
                  const pct = Math.round((pt.revenue / maxRevenue) * 100)
                  return (
                    <div
                      key={pt.date}
                      className="adm-chart-col"
                      title={`${pt.date}: ${pt.orders} đơn — ${formatVnd(pt.revenue)}`}
                    >
                      <div className="adm-chart-bar" style={{ height: `${Math.max(3, pct)}%` }} />
                    </div>
                  )
                })}
              </div>
              <div className="adm-chart-labels">
                {series.map((pt, i) => (
                  <span key={pt.date}>
                    {days <= 14 || i % 3 === 0 ? pt.date.slice(5) : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="adm-panel">
          <div className="adm-panel__head">
            <h3>Trạng thái đơn hàng & liên hệ</h3>
          </div>
          <div className="adm-panel__body">
            <div className="adm-breakdown">
              {ORDER_STATUS_LIST.map((st) => {
                const count = orderBreakdown[st] || 0
                const pct = Math.round((count / totalOrdersForBar) * 100)
                return (
                  <div key={st}>
                    <div className="adm-breakdown__row">
                      <StatusBadge status={st} />
                      <strong>{count}</strong>
                    </div>
                    <div className="adm-breakdown__bar">
                      <div className="adm-breakdown__fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--adm-border)', margin: '16px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              {CONTACT_STATUS_LIST.map((st) => (
                <div key={st} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <StatusBadge status={st} />
                  <strong>{contactBreakdown[st] || 0}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="adm-grid-equal">
        <section className="adm-panel">
          <div className="adm-panel__head">
            <h3>Đơn hàng gần đây</h3>
            <Link to="/admin/orders" className="adm-btn adm-btn--sm">
              Xem tất cả
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState message="Chưa có đơn hàng nào." />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Mã đơn</th>
                    <th>Khách hàng</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.orderCode}</strong>
                        <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>{formatDateTime(o.createdAt)}</div>
                      </td>
                      <td>
                        {o.customerName}
                        <div style={{ fontSize: 12, color: 'var(--adm-text-muted)' }}>{o.customerPhone}</div>
                      </td>
                      <td>{formatVnd(o.totalAmount)}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="adm-panel">
          <div className="adm-panel__head">
            <h3>Nhật ký hoạt động gần đây</h3>
            <Link to="/admin/audit-logs" className="adm-btn adm-btn--sm">
              Xem tất cả
            </Link>
          </div>
          {recentLogs.length === 0 ? (
            <EmptyState message="Chưa có nhật ký hoạt động." />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Người thực hiện</th>
                    <th>Thao tác</th>
                    <th>Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <strong>{l.actorUsername}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--adm-text-muted)' }}>{l.actorRole}</div>
                      </td>
                      <td>
                        <div>{l.summary}</div>
                        <span className="adm-badge adm-badge--neutral" style={{ marginTop: 3 }}>
                          {l.action} · {l.resource}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDateTime(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
