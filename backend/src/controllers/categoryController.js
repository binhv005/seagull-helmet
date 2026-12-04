import { catalogService } from '../services/catalogService.js'
import { sendSuccess } from '../utils/response.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const categoryController = {
  listCategories: asyncHandler(async (_req, res) => {
    const categories = await catalogService.getCategories()
    return sendSuccess(res, categories)
  }),
}
