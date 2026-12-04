import { Category } from '../models/Category.js'
import { Product } from '../models/Product.js'
import { Collection } from '../models/Collection.js'
import { NewsArticle } from '../models/NewsArticle.js'
import { categoryRepository } from '../repositories/categoryRepository.js'
import { recordAuditLog } from '../services/auditService.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const adminCatalogController = {
  // ===== CATEGORIES =====
  listCategories: asyncHandler(async (_req, res) => {
    const [stats, rawDocs] = await Promise.all([
      categoryRepository.findAllWithStats(),
      Category.find({}).sort({ sortOrder: 1 }).lean(),
    ])
    const orderMap = new Map(rawDocs.map((d) => [d.id, d.sortOrder ?? 0]))
    const items = stats.map((c) => ({ ...c, sortOrder: orderMap.get(c.id) ?? 0 }))
    return sendSuccess(res, items)
  }),

  createCategory: asyncHandler(async (req, res) => {
    const exists = await Category.findOne({ id: req.body.id }).lean()
    if (exists) {
      throw new AppError(409, 'CATEGORY_EXISTS', `Mã danh mục "${req.body.id}" đã tồn tại.`)
    }
    const created = await Category.create(req.body)
    await recordAuditLog({
      req,
      action: 'CREATE',
      resource: 'categories',
      resourceId: created.id,
      summary: `Tạo danh mục "${created.name.vi}" (${created.id})`,
    })
    return sendSuccess(res, { id: created.id, name: created.name, image: created.image, sortOrder: created.sortOrder }, 201)
  }),

  updateCategory: asyncHandler(async (req, res) => {
    const updated = await Category.findOneAndUpdate(
      { id: req.params.id },
      { $set: req.body },
      { returnDocument: 'after', runValidators: true }
    ).lean()
    if (!updated) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục.')
    }
    await recordAuditLog({
      req,
      action: 'UPDATE',
      resource: 'categories',
      resourceId: updated.id,
      summary: `Cập nhật danh mục "${updated.name.vi}" (${updated.id})`,
    })
    return sendSuccess(res, { id: updated.id, name: updated.name, image: updated.image, sortOrder: updated.sortOrder })
  }),

  deleteCategory: asyncHandler(async (req, res) => {
    const productCount = await Product.countDocuments({ category: req.params.id })
    if (productCount > 0) {
      throw new AppError(
        400,
        'CATEGORY_IN_USE',
        `Không thể xóa danh mục đang có ${productCount} sản phẩm. Hãy chuyển hoặc xóa sản phẩm trước.`
      )
    }
    const deleted = await Category.findOneAndDelete({ id: req.params.id }).lean()
    if (!deleted) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục.')
    }
    await recordAuditLog({
      req,
      action: 'DELETE',
      resource: 'categories',
      resourceId: deleted.id,
      summary: `Xóa danh mục "${deleted.name.vi}" (${deleted.id})`,
    })
    return sendSuccess(res, { deleted: true, id: deleted.id })
  }),

  // ===== PRODUCTS =====
  listProducts: asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15))
    const q = (req.query.q || '').trim()
    const category = (req.query.category || '').trim()
    const badge = (req.query.badge || '').trim()
    const featured = req.query.featured

    const query = {}
    if (category) query.category = category
    if (badge === 'new' || badge === 'hot') query.badge = badge
    if (featured === 'true') query.featured = true
    if (featured === 'false') query.featured = false
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i')
      query.$or = [{ id: regex }, { sku: regex }, { 'name.vi': regex }, { 'name.en': regex }]
    }

    const [total, items] = await Promise.all([
      Product.countDocuments(query),
      Product.find(query)
        .sort({ sortOrder: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ])

    return sendSuccess(res, {
      items: items.map((p) => ({
        id: p.id,
        sku: p.sku,
        category: p.category,
        price: p.price,
        badge: p.badge || null,
        featured: Boolean(p.featured),
        sizes: p.sizes || [],
        variants: p.variants || [],
        name: p.name,
        short: p.short,
        desc: p.desc,
        specs: p.specs || { vi: [], en: [] },
        sortOrder: p.sortOrder ?? 0,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    })
  }),

  getProduct: asyncHandler(async (req, res) => {
    const doc = await Product.findOne({ id: req.params.id }).lean()
    if (!doc) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm.')
    }
    return sendSuccess(res, {
      id: doc.id,
      sku: doc.sku,
      category: doc.category,
      price: doc.price,
      badge: doc.badge || null,
      featured: Boolean(doc.featured),
      sizes: doc.sizes || [],
      variants: doc.variants || [],
      name: doc.name,
      short: doc.short,
      desc: doc.desc,
      specs: doc.specs || { vi: [], en: [] },
      sortOrder: doc.sortOrder ?? 0,
    })
  }),

  createProduct: asyncHandler(async (req, res) => {
    const [exists, cat] = await Promise.all([
      Product.findOne({ id: req.body.id }).lean(),
      Category.findOne({ id: req.body.category }).lean(),
    ])
    if (exists) {
      throw new AppError(409, 'PRODUCT_EXISTS', `Mã sản phẩm "${req.body.id}" đã tồn tại.`)
    }
    if (!cat) {
      throw new AppError(400, 'INVALID_CATEGORY', `Danh mục "${req.body.category}" không tồn tại.`)
    }
    const created = await Product.create(req.body)
    await recordAuditLog({
      req,
      action: 'CREATE',
      resource: 'products',
      resourceId: created.id,
      summary: `Tạo sản phẩm "${created.name.vi}" (${created.sku})`,
    })
    return sendSuccess(res, created.toObject(), 201)
  }),

  updateProduct: asyncHandler(async (req, res) => {
    const cat = await Category.findOne({ id: req.body.category }).lean()
    if (!cat) {
      throw new AppError(400, 'INVALID_CATEGORY', `Danh mục "${req.body.category}" không tồn tại.`)
    }
    const updated = await Product.findOneAndUpdate(
      { id: req.params.id },
      { $set: req.body },
      { returnDocument: 'after', runValidators: true }
    ).lean()
    if (!updated) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm.')
    }
    await recordAuditLog({
      req,
      action: 'UPDATE',
      resource: 'products',
      resourceId: updated.id,
      summary: `Cập nhật sản phẩm "${updated.name.vi}" (${updated.sku})`,
    })
    return sendSuccess(res, updated)
  }),

  deleteProduct: asyncHandler(async (req, res) => {
    const colCount = await Collection.countDocuments({ product: req.params.id })
    if (colCount > 0) {
      throw new AppError(
        400,
        'PRODUCT_IN_COLLECTION',
        'Không thể xóa sản phẩm đang được gắn làm sản phẩm đại diện trong Lookbook.'
      )
    }
    const deleted = await Product.findOneAndDelete({ id: req.params.id }).lean()
    if (!deleted) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm.')
    }
    await recordAuditLog({
      req,
      action: 'DELETE',
      resource: 'products',
      resourceId: deleted.id,
      summary: `Xóa sản phẩm "${deleted.name.vi}" (${deleted.sku})`,
    })
    return sendSuccess(res, { deleted: true, id: deleted.id })
  }),

  // ===== COLLECTIONS (LOOKBOOK) =====
  listCollections: asyncHandler(async (_req, res) => {
    const docs = await Collection.find({}).sort({ sortOrder: 1 }).lean()
    return sendSuccess(
      res,
      docs.map((d) => ({
        id: d.id,
        product: d.product,
        cover: d.cover,
        name: d.name,
        line: d.line,
        tagline: d.tagline,
        story: d.story,
        forWho: d.forWho,
        gallery: d.gallery || [],
        sortOrder: d.sortOrder ?? 0,
      }))
    )
  }),

  createCollection: asyncHandler(async (req, res) => {
    const [exists, prod] = await Promise.all([
      Collection.findOne({ id: req.body.id }).lean(),
      Product.findOne({ id: req.body.product }).lean(),
    ])
    if (exists) {
      throw new AppError(409, 'COLLECTION_EXISTS', `Mã bộ sưu tập "${req.body.id}" đã tồn tại.`)
    }
    if (!prod) {
      throw new AppError(400, 'INVALID_PRODUCT', `Sản phẩm "${req.body.product}" không tồn tại.`)
    }
    const created = await Collection.create(req.body)
    await recordAuditLog({
      req,
      action: 'CREATE',
      resource: 'collections',
      resourceId: created.id,
      summary: `Tạo bộ sưu tập Lookbook "${created.name}"`,
    })
    return sendSuccess(res, created.toObject(), 201)
  }),

  updateCollection: asyncHandler(async (req, res) => {
    const prod = await Product.findOne({ id: req.body.product }).lean()
    if (!prod) {
      throw new AppError(400, 'INVALID_PRODUCT', `Sản phẩm "${req.body.product}" không tồn tại.`)
    }
    const updated = await Collection.findOneAndUpdate(
      { id: req.params.id },
      { $set: req.body },
      { returnDocument: 'after', runValidators: true }
    ).lean()
    if (!updated) {
      throw new AppError(404, 'COLLECTION_NOT_FOUND', 'Không tìm thấy bộ sưu tập.')
    }
    await recordAuditLog({
      req,
      action: 'UPDATE',
      resource: 'collections',
      resourceId: updated.id,
      summary: `Cập nhật bộ sưu tập Lookbook "${updated.name}"`,
    })
    return sendSuccess(res, updated)
  }),

  deleteCollection: asyncHandler(async (req, res) => {
    const deleted = await Collection.findOneAndDelete({ id: req.params.id }).lean()
    if (!deleted) {
      throw new AppError(404, 'COLLECTION_NOT_FOUND', 'Không tìm thấy bộ sưu tập.')
    }
    await recordAuditLog({
      req,
      action: 'DELETE',
      resource: 'collections',
      resourceId: deleted.id,
      summary: `Xóa bộ sưu tập Lookbook "${deleted.name}"`,
    })
    return sendSuccess(res, { deleted: true, id: deleted.id })
  }),

  // ===== NEWS =====
  listNews: asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15))
    const q = (req.query.q || '').trim()
    const tag = (req.query.tag || '').trim()

    const query = {}
    if (tag) query['tag.en'] = tag
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i')
      query.$or = [{ id: regex }, { 'title.vi': regex }, { 'title.en': regex }]
    }

    const [total, items] = await Promise.all([
      NewsArticle.countDocuments(query),
      NewsArticle.find(query)
        .sort({ date: -1, sortOrder: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ])

    return sendSuccess(res, {
      items: items.map((n) => ({
        id: n.id,
        cover: n.cover || null,
        date: n.date,
        helmets: n.helmets || [],
        featured: Boolean(n.featured),
        spotlight: Boolean(n.spotlight),
        tag: n.tag,
        title: n.title,
        excerpt: n.excerpt,
        body: n.body || { vi: [], en: [] },
        sortOrder: n.sortOrder ?? 0,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    })
  }),

  createNews: asyncHandler(async (req, res) => {
    const exists = await NewsArticle.findOne({ id: req.body.id }).lean()
    if (exists) {
      throw new AppError(409, 'NEWS_EXISTS', `Slug bài viết "${req.body.id}" đã tồn tại.`)
    }
    const created = await NewsArticle.create(req.body)
    await recordAuditLog({
      req,
      action: 'CREATE',
      resource: 'news',
      resourceId: created.id,
      summary: `Tạo bài viết "${created.title.vi}"`,
    })
    return sendSuccess(res, created.toObject(), 201)
  }),

  updateNews: asyncHandler(async (req, res) => {
    const updated = await NewsArticle.findOneAndUpdate(
      { id: req.params.id },
      { $set: req.body },
      { returnDocument: 'after', runValidators: true }
    ).lean()
    if (!updated) {
      throw new AppError(404, 'NEWS_NOT_FOUND', 'Không tìm thấy bài viết.')
    }
    await recordAuditLog({
      req,
      action: 'UPDATE',
      resource: 'news',
      resourceId: updated.id,
      summary: `Cập nhật bài viết "${updated.title.vi}"`,
    })
    return sendSuccess(res, updated)
  }),

  deleteNews: asyncHandler(async (req, res) => {
    const deleted = await NewsArticle.findOneAndDelete({ id: req.params.id }).lean()
    if (!deleted) {
      throw new AppError(404, 'NEWS_NOT_FOUND', 'Không tìm thấy bài viết.')
    }
    await recordAuditLog({
      req,
      action: 'DELETE',
      resource: 'news',
      resourceId: deleted.id,
      summary: `Xóa bài viết "${deleted.title.vi}"`,
    })
    return sendSuccess(res, { deleted: true, id: deleted.id })
  }),
}
