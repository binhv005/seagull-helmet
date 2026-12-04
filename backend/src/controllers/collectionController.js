import { contentService } from '../services/contentService.js'
import { sendSuccess } from '../utils/response.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const collectionController = {
  listCollections: asyncHandler(async (_req, res) => {
    const collections = await contentService.getCollections()
    return sendSuccess(res, collections)
  }),
}
