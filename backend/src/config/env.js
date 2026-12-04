import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const BACKEND_ROOT = path.resolve(__dirname, '../..')

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') })

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/seagull_helmets',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 120,
  writeRateLimitMax: Number(process.env.WRITE_RATE_LIMIT_MAX) || 15,
  jwtSecret: process.env.JWT_SECRET || 'seagull_helmets_dev_jwt_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  adminDefault: {
    username: process.env.ADMIN_DEFAULT_USERNAME || 'admin',
    email: process.env.ADMIN_DEFAULT_EMAIL || 'admin@seagullhelmets.vn',
    password: process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@123456',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'seagull-helmet',
  },
}
