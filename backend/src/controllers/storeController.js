import { contentService } from '../services/contentService.js'
import { sendSuccess } from '../utils/response.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const storeController = {
  getStore: asyncHandler(async (_req, res) => {
    const store = await contentService.getStore()
    return sendSuccess(res, store)
  }),
}
