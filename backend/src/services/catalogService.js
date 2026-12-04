import { categoryRepository } from '../repositories/categoryRepository.js'
import { productRepository } from '../repositories/productRepository.js'
import { AppError } from '../utils/AppError.js'

export const catalogService = {
  getCategories() {
    return categoryRepository.findAllWithStats()
  },

  getProducts(filters) {
    return productRepository.findAll(filters)
  },

  async getProductDetail(id) {
    const found = await productRepository.findById(id)
    if (!found) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm.')
    }
    const { product, sortOrder } = found
    const [category, related, spotlight] = await Promise.all([
      categoryRepository.findById(product.category),
      productRepository.findRelated(product.category, product.id, 4),
      productRepository.findSpotlight(product.id, sortOrder),
    ])

    return {
      product,
      category,
      related,
      spotlight,
    }
  },
}
