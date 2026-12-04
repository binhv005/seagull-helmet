import { Collection } from '../models/Collection.js'
import { productRepository } from './productRepository.js'

export const collectionRepository = {
  async findAll() {
    const docs = await Collection.find({}).sort({ sortOrder: 1 }).lean()
    const productIds = docs.map((d) => d.product)
    const products = await productRepository.findByIds(productIds)
    const productMap = new Map(products.map((p) => [p.id, p]))

    return docs.map((d) => ({
      id: d.id,
      product: d.product,
      cover: d.cover,
      name: d.name,
      line: d.line,
      tagline: { vi: d.tagline.vi, en: d.tagline.en },
      story: { vi: d.story.vi, en: d.story.en },
      forWho: { vi: d.forWho.vi, en: d.forWho.en },
      gallery: d.gallery || [],
      productDetail: productMap.get(d.product) || null,
    }))
  },
}
