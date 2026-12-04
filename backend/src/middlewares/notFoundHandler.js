import { sendError } from '../utils/response.js'

export function notFoundHandler(req, res) {
  return sendError(res, 404, 'ENDPOINT_NOT_FOUND', `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`)
}
