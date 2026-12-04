import { Router } from 'express'
import { pingDb } from '../config/db.js'
import { sendError, sendSuccess } from '../utils/response.js'
import storeRoutes from './storeRoutes.js'
import categoryRoutes from './categoryRoutes.js'
import productRoutes from './productRoutes.js'
import collectionRoutes from './collectionRoutes.js'
import newsRoutes from './newsRoutes.js'
import orderRoutes from './orderRoutes.js'
import contactRoutes from './contactRoutes.js'
import adminRoutes from './adminRoutes.js'

const router = Router()

router.get('/health', async (_req, res) => {
  try {
    const ok = await pingDb()
    if (!ok) {
      return sendError(res, 503, 'DB_UNAVAILABLE', 'Không thể kết nối cơ sở dữ liệu.')
    }
    return sendSuccess(res, {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    })
  } catch {
    return sendError(res, 503, 'DB_UNAVAILABLE', 'Không thể kết nối cơ sở dữ liệu.')
  }
})

router.use('/store', storeRoutes)
router.use('/categories', categoryRoutes)
router.use('/products', productRoutes)
router.use('/collections', collectionRoutes)
router.use('/news', newsRoutes)
router.use('/orders', orderRoutes)
router.use('/contacts', contactRoutes)
router.use('/admin', adminRoutes)

export default router
