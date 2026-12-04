import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { AdminUser } from '../models/AdminUser.js'
import { AuditLog } from '../models/AuditLog.js'
import { recordAuditLog } from '../services/auditService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function serializeAdmin(u) {
  return {
    id: u._id.toString(),
    username: u.username,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    isActive: Boolean(u.isActive),
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  }
}

export const adminSystemController = {
  // ===== ADMIN USERS =====
  listUsers: asyncHandler(async (req, res) => {
    const q = (req.query.q || '').trim()
    const role = (req.query.role || '').trim()
    const status = (req.query.status || '').trim()

    const query = {}
    if (role) query.role = role
    if (status === 'active') query.isActive = true
    if (status === 'locked') query.isActive = false
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i')
      query.$or = [{ username: regex }, { email: regex }, { fullName: regex }]
    }

    const users = await AdminUser.find(query).sort({ createdAt: -1 }).lean()
    return sendSuccess(res, users.map(serializeAdmin))
  }),

  getUser: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }
    const [user, recentLogs] = await Promise.all([
      AdminUser.findById(req.params.id).lean(),
      AuditLog.find({ actorId: req.params.id }).sort({ createdAt: -1 }).limit(20).lean(),
    ])
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }
    return sendSuccess(res, {
      user: serializeAdmin(user),
      recentLogs: recentLogs.map((l) => ({
        id: l._id.toString(),
        action: l.action,
        resource: l.resource,
        resourceId: l.resourceId,
        summary: l.summary,
        createdAt: l.createdAt.toISOString(),
      })),
    })
  }),

  createUser: asyncHandler(async (req, res) => {
    const { username, email, fullName, password, role, isActive } = req.body
    const duplicate = await AdminUser.findOne({ $or: [{ username }, { email }] }).lean()
    if (duplicate) {
      throw new AppError(409, 'USER_EXISTS', 'Tên đăng nhập hoặc email đã được sử dụng.')
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const created = await AdminUser.create({
      username,
      email,
      fullName,
      passwordHash,
      role,
      isActive,
    })

    await recordAuditLog({
      req,
      action: 'CREATE',
      resource: 'admin_users',
      resourceId: created._id.toString(),
      summary: `Tạo tài khoản quản trị "${created.username}" (${created.role})`,
    })

    return sendSuccess(res, serializeAdmin(created.toObject()), 201)
  }),

  updateUser: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }
    const target = await AdminUser.findById(req.params.id)
    if (!target) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }

    const isSelf = target._id.toString() === req.admin.id
    if (isSelf && !req.body.isActive) {
      throw new AppError(400, 'SELF_LOCK_FORBIDDEN', 'Bạn không thể tự khóa tài khoản của chính mình.')
    }
    if (isSelf && req.body.role !== target.role) {
      throw new AppError(400, 'SELF_ROLE_FORBIDDEN', 'Bạn không thể tự thay đổi vai trò của chính mình.')
    }

    if (target.role === 'super_admin' && (req.body.role !== 'super_admin' || !req.body.isActive)) {
      const otherSuperAdmins = await AdminUser.countDocuments({
        _id: { $ne: target._id },
        role: 'super_admin',
        isActive: true,
      })
      if (otherSuperAdmins === 0) {
        throw new AppError(400, 'LAST_SUPER_ADMIN', 'Hệ thống phải có ít nhất 1 tài khoản Super Admin đang hoạt động.')
      }
    }

    const emailConflict = await AdminUser.findOne({ _id: { $ne: target._id }, email: req.body.email }).lean()
    if (emailConflict) {
      throw new AppError(409, 'EMAIL_EXISTS', 'Email đã được sử dụng bởi tài khoản khác.')
    }

    target.email = req.body.email
    target.fullName = req.body.fullName
    target.role = req.body.role
    target.isActive = req.body.isActive
    await target.save()

    await recordAuditLog({
      req,
      action: 'UPDATE',
      resource: 'admin_users',
      resourceId: target._id.toString(),
      summary: `Cập nhật tài khoản "${target.username}" (role: ${target.role}, active: ${target.isActive})`,
    })

    return sendSuccess(res, serializeAdmin(target.toObject()))
  }),

  resetUserPassword: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }
    const target = await AdminUser.findById(req.params.id).select('+passwordHash')
    if (!target) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }

    target.passwordHash = await bcrypt.hash(req.body.newPassword, 10)
    target.tokenVersion = (target.tokenVersion ?? 0) + 1
    await target.save()

    await recordAuditLog({
      req,
      action: 'RESET_PASSWORD',
      resource: 'admin_users',
      resourceId: target._id.toString(),
      summary: `Đặt lại mật khẩu cho tài khoản "${target.username}"`,
    })

    return sendSuccess(res, { reset: true })
  }),

  deleteUser: asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }
    if (req.params.id === req.admin.id) {
      throw new AppError(400, 'SELF_DELETE_FORBIDDEN', 'Bạn không thể tự xóa tài khoản của chính mình.')
    }
    const target = await AdminUser.findById(req.params.id)
    if (!target) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản quản trị.')
    }
    if (target.role === 'super_admin') {
      const otherSuperAdmins = await AdminUser.countDocuments({
        _id: { $ne: target._id },
        role: 'super_admin',
        isActive: true,
      })
      if (otherSuperAdmins === 0) {
        throw new AppError(400, 'LAST_SUPER_ADMIN', 'Không thể xóa Super Admin cuối cùng của hệ thống.')
      }
    }

    await AdminUser.deleteOne({ _id: target._id })

    await recordAuditLog({
      req,
      action: 'DELETE',
      resource: 'admin_users',
      resourceId: target._id.toString(),
      summary: `Xóa tài khoản quản trị "${target.username}"`,
    })

    return sendSuccess(res, { deleted: true, id: target._id.toString() })
  }),

  // ===== AUDIT LOGS =====
  listAuditLogs: asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
    const resource = (req.query.resource || '').trim()
    const action = (req.query.action || '').trim()
    const q = (req.query.q || '').trim()

    const query = {}
    if (resource) query.resource = resource
    if (action) query.action = action
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i')
      query.$or = [{ actorUsername: regex }, { summary: regex }, { resourceId: regex }]
    }

    const [total, logs] = await Promise.all([
      AuditLog.countDocuments(query),
      AuditLog.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ])

    return sendSuccess(res, {
      items: logs.map((l) => ({
        id: l._id.toString(),
        actorUsername: l.actorUsername,
        actorRole: l.actorRole,
        action: l.action,
        resource: l.resource,
        resourceId: l.resourceId,
        summary: l.summary,
        ip: l.ip,
        createdAt: l.createdAt.toISOString(),
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    })
  }),
}
