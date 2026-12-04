import { ZodError } from 'zod'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import { sendError } from '../utils/response.js'

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details)
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }))
    return sendError(res, 400, 'VALIDATION_ERROR', 'Dữ liệu đầu vào không hợp lệ.', details)
  }

  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return sendError(res, 400, 'INVALID_JSON', 'Payload JSON không hợp lệ.')
  }

  if (err?.message === 'CORS_NOT_ALLOWED') {
    return sendError(res, 403, 'CORS_FORBIDDEN', 'Origin không được phép truy cập.')
  }

  if (env.nodeEnv !== 'production' && env.nodeEnv !== 'test') {
    console.error('[Error]', err)
  }

  return sendError(res, 500, 'INTERNAL_SERVER_ERROR', 'Đã có lỗi xảy ra trên máy chủ.')
}
