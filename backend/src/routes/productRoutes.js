import { Router } from 'express'
import { productController } from '../controllers/productController.js'
import { validate } from '../middlewares/validate.js'
import { listProductsQuerySchema } from '../validators/productValidator.js'

const router = Router()
router.get('/', validate(listProductsQuerySchema, 'query'), productController.listProducts)
router.get('/:id', productController.getProduct)

export default router
