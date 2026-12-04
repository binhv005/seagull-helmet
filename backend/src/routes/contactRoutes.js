import { Router } from 'express'
import { contactController } from '../controllers/contactController.js'
import { validate } from '../middlewares/validate.js'
import { writeRateLimiter } from '../middlewares/rateLimiter.js'
import { createContactSchema } from '../validators/contactValidator.js'

const router = Router()
router.post('/', writeRateLimiter, validate(createContactSchema, 'body'), contactController.createContact)

export default router
