import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

const makeLimiter = (max) =>
  rateLimit({
    windowMs: env.rateLimitWindowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.nodeEnv === 'test',
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ít phút.',
        },
      })
    },
  })

export const apiRateLimiter = makeLimiter(env.rateLimitMax)
export const writeRateLimiter = makeLimiter(env.writeRateLimitMax)
export const authRateLimiter = makeLimiter(10)
