import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { Category } from '../models/Category.js'
import { Collection } from '../models/Collection.js'
import { NewsArticle } from '../models/NewsArticle.js'
import { ContactMessage } from '../models/ContactMessage.js'
import { AdminUser } from '../models/AdminUser.js'
import { AuditLog } from '../models/AuditLog.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const adminDashboardController = {
  getOverview: asyncHandler(async (req, res) => {
    const rawDays = Number(req.query.days) || 14
    const days = [7, 14, 30].includes(rawDays) ? rawDays : 14

    const startDate = new Date()
    startDate.setHours(0, 0, 0, 0)
    startDate.setDate(startDate.getDate() - (days - 1))

    const [
      totalProducts,
      totalCategories,
      totalCollections,
      totalNews,
      totalAdmins,
      activeAdmins,
      orderStatusAgg,
      contactStatusAgg,
      dailyOrdersAgg,
      recentOrders,
      recentContacts,
      recentLogs,
    ] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      Collection.countDocuments(),
      NewsArticle.countDocuments(),
      AdminUser.countDocuments(),
      AdminUser.countDocuments({ isActive: true }),
      Order.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
      ]),
      ContactMessage.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orders: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $ne: ['$status', 'cancelled'] }, '$totalAmount', 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.find({}).sort({ createdAt: -1 }).limit(6).lean(),
      ContactMessage.find({}).sort({ createdAt: -1 }).limit(5).lean(),
      AuditLog.find({}).sort({ createdAt: -1 }).limit(8).lean(),
    ])

    const orderBreakdown = { pending: 0, confirmed: 0, shipping: 0, completed: 0, cancelled: 0 }
    let totalOrders = 0
    let totalRevenue = 0
    let completedRevenue = 0
    for (const row of orderStatusAgg) {
      if (row._id in orderBreakdown) orderBreakdown[row._id] = row.count
      totalOrders += row.count
      if (row._id !== 'cancelled') totalRevenue += row.revenue
      if (row._id === 'completed') completedRevenue += row.revenue
    }

    const contactBreakdown = { new: 0, in_progress: 0, resolved: 0 }
    let totalContacts = 0
    for (const row of contactStatusAgg) {
      if (row._id in contactBreakdown) contactBreakdown[row._id] = row.count
      totalContacts += row.count
    }

    const dailyMap = new Map(dailyOrdersAgg.map((d) => [d._id, d]))
    const series = []
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate)
      d.setDate(startDate.getDate() + i)
      const key = d.toISOString().slice(0, 10)
      const found = dailyMap.get(key)
      series.push({
        date: key,
        orders: found ? found.orders : 0,
        revenue: found ? found.revenue : 0,
      })
    }

    return sendSuccess(res, {
      kpis: {
        totalRevenue,
        completedRevenue,
        totalOrders,
        pendingOrders: orderBreakdown.pending,
        totalProducts,
        totalCategories,
        totalCollections,
        totalNews,
        totalContacts,
        newContacts: contactBreakdown.new,
        totalAdmins,
        activeAdmins,
      },
      orderBreakdown,
      contactBreakdown,
      series,
      recentOrders: recentOrders.map((o) => ({
        id: o._id.toString(),
        orderCode: o.orderCode,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        totalAmount: o.totalAmount,
        status: o.status,
        itemCount: (o.items || []).reduce((s, i) => s + i.quantity, 0),
        createdAt: o.createdAt.toISOString(),
      })),
      recentContacts: recentContacts.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        phone: c.phone,
        topic: c.topic,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
      })),
      recentLogs: recentLogs.map((l) => ({
        id: l._id.toString(),
        actorUsername: l.actorUsername,
        actorRole: l.actorRole,
        action: l.action,
        resource: l.resource,
        resourceId: l.resourceId,
        summary: l.summary,
        createdAt: l.createdAt.toISOString(),
      })),
    })
  }),
}
