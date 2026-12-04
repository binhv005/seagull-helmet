import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { env } from './config/env.js'
import apiRoutes from './routes/index.js'
import { apiRateLimiter } from './middlewares/rateLimiter.js'
import { notFoundHandler } from './middlewares/notFoundHandler.js'
import { errorHandler } from './middlewares/errorHandler.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true)
        }
        return callback(new Error('CORS_NOT_ALLOWED'))
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    })
  )
  app.use(express.json({ limit: '500kb' }))
  app.use('/api', apiRateLimiter, apiRoutes)
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
