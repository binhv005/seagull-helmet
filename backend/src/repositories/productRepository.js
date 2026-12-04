import { Product } from '../models/Product.js'

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const PRICE_STEP = 50000

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function serializeProduct(doc) {
  return {
    id: doc.id,
    sku: doc.sku,
    category: doc.category,
    price: doc.price,
    badge: doc.badge || undefined,
    featured: Boolean(doc.featured),
    sizes: doc.sizes || [],
    variants: (doc.variants || []).map((v) => ({
      id: v.id,
      image: v.image,
      color: { vi: v.color.vi, en: v.color.en },
      colorFamily: v.colorFamily,
    })),
    name: { vi: doc.name.vi, en: doc.name.en },
    short: { vi: doc.short.vi, en: doc.short.en },
    desc: { vi: doc.desc.vi, en: doc.desc.en },
    specs: {
      vi: doc.specs?.vi || [],
      en: doc.specs?.en || [],
    },
  }
}

export const productRepository = {
  async findAll(filters = {}) {
    const query = {}

    if (filters.category?.length) {
      query.category = { $in: filters.category }
    }

    if (filters.size?.length) {
      query.sizes = { $in: filters.size }
    }

    if (filters.colorFamily?.length) {
      query['variants.colorFamily'] = { $in: filters.colorFamily }
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.price = {}
      if (filters.minPrice !== undefined) query.price.$gte = filters.minPrice
      if (filters.maxPrice !== undefined) query.price.$lte = filters.maxPrice
    }

    if (filters.featured !== undefined) {
      query.featured = Boolean(filters.featured)
    }

    if (filters.badge === 'any') {
      query.badge = { $ne: null }
    } else if (filters.badge) {
      query.badge = filters.badge
    }

    if (filters.q) {
      const regex = new RegExp(escapeRegex(filters.q), 'i')
      query.$or = [
        { 'name.vi': regex },
        { 'name.en': regex },
        { sku: regex },
        { 'variants.color.vi': regex },
        { 'variants.color.en': regex },
      ]
    }

    const limit = filters.limit || 50
    const page = filters.page || 1
    const skip = (page - 1) * limit

    let rowsPromise
    if (filters.sort === 'new') {
      rowsPromise = Product.aggregate([
        { $match: query },
        { $addFields: { _isNewRank: { $cond: [{ $eq: ['$badge', 'new'] }, 0, 1] } } },
        { $sort: { _isNewRank: 1, sortOrder: 1 } },
        { $skip: skip },
        { $limit: limit },
      ])
    } else {
      let sortObj = { sortOrder: 1 }
      let collation = null

      if (filters.sort === 'asc') {
        sortObj = { price: 1, sortOrder: 1 }
      } else if (filters.sort === 'desc') {
        sortObj = { price: -1, sortOrder: 1 }
      } else if (filters.sort === 'name') {
        const langField = filters.lang === 'en' ? 'name.en' : 'name.vi'
        sortObj = { [langField]: 1, sortOrder: 1 }
        collation = { locale: filters.lang === 'en' ? 'en' : 'vi', strength: 2 }
      }

      let cursor = Product.find(query).sort(sortObj).skip(skip).limit(limit)
      if (collation) cursor = cursor.collation(collation)
      rowsPromise = cursor.lean()
    }

    const [total, rows, maxPriceAgg, availSizesRaw] = await Promise.all([
      Product.countDocuments(query),
      rowsPromise,
      Product.aggregate([{ $group: { _id: null, maxPrice: { $max: '$price' } } }]),
      Product.distinct('sizes'),
    ])

    const maxPrice = maxPriceAgg[0]?.maxPrice || 0
    const priceMax = Math.ceil(maxPrice / PRICE_STEP) * PRICE_STEP
    const availableSizes = SIZE_ORDER.filter((s) => availSizesRaw.includes(s))

    return {
      items: rows.map(serializeProduct),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      meta: {
        priceBounds: { min: 0, max: priceMax },
        availableSizes,
      },
    }
  },

  async findById(id) {
    const doc = await Product.findOne({ id }).lean()
    if (!doc) return null
    return { product: serializeProduct(doc), sortOrder: doc.sortOrder }
  },

  async findRelated(categoryId, excludeId, limit = 4) {
    const docs = await Product.find({ category: categoryId, id: { $ne: excludeId } })
      .sort({ sortOrder: 1 })
      .limit(limit)
      .lean()
    return docs.map(serializeProduct)
  },

  async findSpotlight(excludeId, productSortOrder = 0) {
    const docs = await Product.find({ badge: 'new', id: { $ne: excludeId } })
      .sort({ sortOrder: 1 })
      .lean()
    if (!docs.length) return null
    const picked = docs[productSortOrder % docs.length]
    return serializeProduct(picked)
  },

  async findByIds(ids) {
    if (!ids.length) return []
    const unique = [...new Set(ids)]
    const docs = await Product.find({ id: { $in: unique } }).lean()
    return docs.map(serializeProduct)
  },
}
