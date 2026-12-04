import { storeRepository } from '../repositories/storeRepository.js'
import { collectionRepository } from '../repositories/collectionRepository.js'
import { newsRepository } from '../repositories/newsRepository.js'
import { AppError } from '../utils/AppError.js'

export const contentService = {
  async getStore() {
    const store = await storeRepository.get()
    if (!store) {
      throw new AppError(404, 'STORE_NOT_CONFIGURED', 'Thông tin cửa hàng chưa được thiết lập.')
    }
    return store
  },

  getCollections() {
    return collectionRepository.findAll()
  },

  getNewsList(filters) {
    return newsRepository.findAll(filters)
  },

  async getNewsDetail(id) {
    const article = await newsRepository.findById(id)
    if (!article) {
      throw new AppError(404, 'NEWS_NOT_FOUND', 'Không tìm thấy bài viết.')
    }
    const more = await newsRepository.findMore(id, 3)
    return {
      article,
      more,
    }
  },
}
