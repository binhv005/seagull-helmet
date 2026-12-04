import { Category } from '../models/Category.js'
import { Product } from '../models/Product.js'

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

export const categoryRepository = {
  async findAllWithStats() {
    const [categories, productStats] = await Promise.all([
      Category.find({}).sort({ sortOrder: 1 }).lean(),
      Product.aggregate([
        {
          $group: {
            _id: '$category',
            productCount: { $sum: 1 },
            minPrice: { $min: '$price' },
            colorCount: { $sum: { $size: { $ifNull: ['$variants', []] } } },
            allSizes: { $push: '$sizes' },
          },
        },
      ]),
    ])

    const statsByCat = new Map(productStats.map((r) => [r._id, r]))

    return categories.map((c) => {
      const st = statsByCat.get(c.id)
      const rawSizeSet = new Set((st?.allSizes || []).flat())
      const sizes = SIZE_ORDER.filter((s) => rawSizeSet.has(s))

      return {
        id: c.id,
        image: c.image,
        name: { vi: c.name.vi, en: c.name.en },
        productCount: st ? st.productCount : 0,
        colorCount: st ? st.colorCount : 0,
        minPrice: st?.minPrice ?? 0,
        sizes,
      }
    })
  },

  async findById(id) {
    const doc = await Category.findOne({ id }).lean()
    if (!doc) return null
    return {
      id: doc.id,
      image: doc.image,
      name: { vi: doc.name.vi, en: doc.name.en },
    }
  },
}
