import { Router } from 'express'
import { orderController } from '../controllers/orderController.js'
import { validate } from '../middlewares/validate.js'
import { writeRateLimiter } from '../middlewares/rateLimiter.js'
import { createOrderSchema } from '../validators/orderValidator.js'

const router = Router()
router.post('/', writeRateLimiter, validate(createOrderSchema, 'body'), orderController.createOrder)

export default router
