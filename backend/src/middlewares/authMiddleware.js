import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AdminUser } from '../models/AdminUser.js'
import { AppError } from '../utils/AppError.js'

export function signAdminToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      username: user.username,
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  )
}

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập quản trị.')
    }

    const token = authHeader.slice(7).trim()
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Token không hợp lệ.')
    }

    let payload
    try {
      payload = jwt.verify(token, env.jwtSecret)
    } catch {
      throw new AppError(401, 'TOKEN_INVALID', 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.')
    }

    const user = await AdminUser.findById(payload.sub).lean()
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản quản trị không tồn tại.')
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản của bạn đã bị khóa.')
    }

    if ((payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      throw new AppError(401, 'TOKEN_REVOKED', 'Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.')
    }

    req.admin = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    }

    return next()
  } catch (err) {
    return next(err)
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.admin) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập quản trị.'))
    }
    if (!allowedRoles.includes(req.admin.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.'))
    }
    return next()
  }
}
