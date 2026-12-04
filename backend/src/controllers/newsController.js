import { contentService } from '../services/contentService.js'
import { sendSuccess } from '../utils/response.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const newsController = {
  listNews: asyncHandler(async (req, res) => {
    const result = await contentService.getNewsList(req.query)
    return sendSuccess(res, result)
  }),

  getNewsDetail: asyncHandler(async (req, res) => {
    const result = await contentService.getNewsDetail(req.params.id)
    return sendSuccess(res, result)
  }),
}
