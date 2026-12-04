import { Router } from 'express'
import { newsController } from '../controllers/newsController.js'
import { validate } from '../middlewares/validate.js'
import { listNewsQuerySchema } from '../validators/newsValidator.js'

const router = Router()
router.get('/', validate(listNewsQuerySchema, 'query'), newsController.listNews)
router.get('/:id', newsController.getNewsDetail)

export default router
