import { orderService } from '../services/orderService.js'
import { sendSuccess } from '../utils/response.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const orderController = {
  createOrder: asyncHandler(async (req, res) => {
    const order = await orderService.createOrder(req.body)
    return sendSuccess(res, order, 201)
  }),
}
