import { catalogService } from '../services/catalogService.js'
import { sendSuccess } from '../utils/response.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const productController = {
  listProducts: asyncHandler(async (req, res) => {
    const result = await catalogService.getProducts(req.query)
    return sendSuccess(res, result)
  }),

  getProduct: asyncHandler(async (req, res) => {
    const result = await catalogService.getProductDetail(req.params.id)
    return sendSuccess(res, result)
  }),
}
