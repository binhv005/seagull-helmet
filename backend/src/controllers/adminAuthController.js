import bcrypt from 'bcryptjs'
import { AdminUser } from '../models/AdminUser.js'
import { signAdminToken } from '../middlewares/authMiddleware.js'
import { recordAuditLog } from '../services/auditService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const adminAuthController = {
  login: asyncHandler(async (req, res) => {
    const { username, password } = req.body
    const identifier = username.trim().toLowerCase()

    const user = await AdminUser.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    }).select('+passwordHash')

    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không chính xác.')
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản quản trị đã bị khóa. Vui lòng liên hệ Super Admin.')
    }

    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không chính xác.')
    }

    user.lastLoginAt = new Date()
    await user.save()

    const token = signAdminToken(user)
    const profile = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      lastLoginAt: user.lastLoginAt.toISOString(),
    }

    await recordAuditLog({
      req,
      actor: profile,
      action: 'LOGIN',
      resource: 'auth',
      resourceId: profile.id,
      summary: `${profile.username} đăng nhập hệ thống quản trị`,
    })

    return sendSuccess(res, { token, user: profile })
  }),

  me: asyncHandler(async (req, res) => {
    const user = await AdminUser.findById(req.admin.id).lean()
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại.')
    }
    return sendSuccess(res, {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      createdAt: user.createdAt.toISOString(),
    })
  }),

  changePassword: asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body
    const user = await AdminUser.findById(req.admin.id).select('+passwordHash')
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.')
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) {
      throw new AppError(400, 'INVALID_CURRENT_PASSWORD', 'Mật khẩu hiện tại không đúng.')
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10)
    user.tokenVersion = (user.tokenVersion ?? 0) + 1
    await user.save()

    await recordAuditLog({
      req,
      action: 'CHANGE_PASSWORD',
      resource: 'auth',
      resourceId: req.admin.id,
      summary: `${req.admin.username} đã đổi mật khẩu cá nhân`,
    })

    return sendSuccess(res, { changed: true })
  }),

  logout: asyncHandler(async (req, res) => {
    await AdminUser.updateOne({ _id: req.admin.id }, { $inc: { tokenVersion: 1 } })
    await recordAuditLog({
      req,
      action: 'LOGOUT',
      resource: 'auth',
      resourceId: req.admin.id,
      summary: `${req.admin.username} đăng xuất hệ thống quản trị`,
    })
    return sendSuccess(res, { loggedOut: true })
  }),
}
