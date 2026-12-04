import mongoose from 'mongoose'
import { Order } from '../models/Order.js'
import { ContactMessage } from '../models/ContactMessage.js'
import { StoreSetting } from '../models/StoreSetting.js'
import { recordAuditLog } from '../services/auditService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function serializeOrder(o) {
  return {
    id: o._id.toString(),
    orderCode: o.orderCode,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerAddress: o.customerAddress,
    note: o.note || '',
    subtotal: o.subtotal,
    totalAmount: o.totalAmount,
    status: o.status,
    itemCount: (o.items || []).reduce((s, i) => s + i.quantity, 0),
    items: o.items || [],
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  }
}

export const adminOperationsController = {
  // ===== ORDERS =====
  listOrders: asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15))
    const status = (req.query.status || '').trim()
    const q = (req.query.q || '').trim()

    const query = {}
    if (status) query.status = status
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i')
      query.$or = [
        { orderCode: regex },
        { customerName: regex },
        { customerPhone: regex },
        { customerAddress: regex },
      ]
    }

    const [total, items] = await Promise.all([
      Order.countDocuments(query),
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ])

    return sendSuccess(res, {
      items: items.map(serializeOrder),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    })
  }),

  getOrder: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.')
    }
    const order = await Order.findById(req.params.id).lean()
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.')
    }
    return sendSuccess(res, serializeOrder(order))
  }),

  updateOrderStatus: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.')
    }
    const order = await Order.findById(req.params.id)
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.')
    }
    const prevStatus = order.status
    order.status = req.body.status
    await order.save()

    await recordAuditLog({
      req,
      action: 'UPDATE_STATUS',
      resource: 'orders',
      resourceId: order._id.toString(),
      summary: `Đổi trạng thái đơn ${order.orderCode}: ${prevStatus} → ${order.status}`,
      meta: { orderCode: order.orderCode, from: prevStatus, to: order.status },
    })

    return sendSuccess(res, serializeOrder(order.toObject()))
  }),

  deleteOrder: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.')
    }
    const order = await Order.findByIdAndDelete(req.params.id).lean()
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.')
    }
    await recordAuditLog({
      req,
      action: 'DELETE',
      resource: 'orders',
      resourceId: order._id.toString(),
      summary: `Xóa đơn hàng ${order.orderCode} (${order.customerName})`,
    })
    return sendSuccess(res, { deleted: true, id: order._id.toString() })
  }),

  // ===== CONTACTS =====
  listContacts: asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15))
    const status = (req.query.status || '').trim()
    const q = (req.query.q || '').trim()

    const query = {}
    if (status) query.status = status
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i')
      query.$or = [{ name: regex }, { phone: regex }, { email: regex }, { topic: regex }, { message: regex }]
    }

    const [total, items] = await Promise.all([
      ContactMessage.countDocuments(query),
      ContactMessage.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ])

    return sendSuccess(res, {
      items: items.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        phone: c.phone,
        email: c.email || '',
        topic: c.topic,
        message: c.message,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    })
  }),

  updateContactStatus: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Không tìm thấy yêu cầu liên hệ.')
    }
    const contact = await ContactMessage.findById(req.params.id)
    if (!contact) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Không tìm thấy yêu cầu liên hệ.')
    }
    const prevStatus = contact.status
    contact.status = req.body.status
    await contact.save()

    await recordAuditLog({
      req,
      action: 'UPDATE_STATUS',
      resource: 'contacts',
      resourceId: contact._id.toString(),
      summary: `Cập nhật liên hệ của "${contact.name}": ${prevStatus} → ${contact.status}`,
    })

    return sendSuccess(res, {
      id: contact._id.toString(),
      name: contact.name,
      phone: contact.phone,
      email: contact.email,
      topic: contact.topic,
      message: contact.message,
      status: contact.status,
      createdAt: contact.createdAt.toISOString(),
    })
  }),

  deleteContact: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Không tìm thấy yêu cầu liên hệ.')
    }
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id).lean()
    if (!deleted) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Không tìm thấy yêu cầu liên hệ.')
    }
    await recordAuditLog({
      req,
      action: 'DELETE',
      resource: 'contacts',
      resourceId: deleted._id.toString(),
      summary: `Xóa liên hệ của "${deleted.name}" (${deleted.phone})`,
    })
    return sendSuccess(res, { deleted: true, id: deleted._id.toString() })
  }),

  // ===== STORE SETTINGS =====
  getStore: asyncHandler(async (_req, res) => {
    const doc = await StoreSetting.findOne({ key: 'default' }).lean()
    if (!doc) {
      throw new AppError(404, 'STORE_NOT_CONFIGURED', 'Thông tin cửa hàng chưa được thiết lập.')
    }
    return sendSuccess(res, {
      name: doc.name,
      address: doc.address,
      contactPerson: doc.contactPerson,
      phone: doc.phone,
      phoneRaw: doc.phoneRaw,
      facebook: doc.facebook,
      zalo: doc.zalo,
      instagram: doc.instagram,
      tiktok: doc.tiktok,
      mapLink: doc.mapLink,
      mapEmbed: doc.mapEmbed,
      hours: doc.hours,
      updatedAt: doc.updatedAt?.toISOString(),
    })
  }),

  updateStore: asyncHandler(async (req, res) => {
    const updated = await StoreSetting.findOneAndUpdate(
      { key: 'default' },
      { $set: { key: 'default', ...req.body } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean()

    await recordAuditLog({
      req,
      action: 'UPDATE',
      resource: 'store_settings',
      resourceId: 'default',
      summary: `Cập nhật thông tin cửa hàng "${updated.name}"`,
    })

    return sendSuccess(res, {
      name: updated.name,
      address: updated.address,
      contactPerson: updated.contactPerson,
      phone: updated.phone,
      phoneRaw: updated.phoneRaw,
      facebook: updated.facebook,
      zalo: updated.zalo,
      instagram: updated.instagram,
      tiktok: updated.tiktok,
      mapLink: updated.mapLink,
      mapEmbed: updated.mapEmbed,
      hours: updated.hours,
      updatedAt: updated.updatedAt?.toISOString(),
    })
  }),
}
