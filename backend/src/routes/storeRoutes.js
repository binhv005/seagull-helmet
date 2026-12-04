import { Router } from 'express'
import { storeController } from '../controllers/storeController.js'

const router = Router()
router.get('/', storeController.getStore)

export default router
