import { NewsArticle } from '../models/NewsArticle.js'

function serializeArticle(doc) {
  return {
    id: doc.id,
    cover: doc.cover || undefined,
    date: doc.date,
    helmets: doc.helmets || [],
    featured: Boolean(doc.featured),
    spotlight: Boolean(doc.spotlight),
    tag: { vi: doc.tag.vi, en: doc.tag.en },
    title: { vi: doc.title.vi, en: doc.title.en },
    excerpt: { vi: doc.excerpt.vi, en: doc.excerpt.en },
    body: {
      vi: doc.body?.vi || [],
      en: doc.body?.en || [],
    },
  }
}

export const newsRepository = {
  async findAll({ tag, limit } = {}) {
    const query = {}
    if (tag) {
      query['tag.en'] = tag
    }

    let cursor = NewsArticle.find(query).sort({ date: -1, sortOrder: 1 })
    if (limit) cursor = cursor.limit(limit)

    const [docs, allTagDocs] = await Promise.all([
      cursor.lean(),
      NewsArticle.find({}, { tag: 1, date: 1, sortOrder: 1 }).sort({ date: -1, sortOrder: 1 }).lean(),
    ])

    const seenTags = new Set()
    const tags = []
    for (const d of allTagDocs) {
      const key = `${d.tag.vi}||${d.tag.en}`
      if (!seenTags.has(key)) {
        seenTags.add(key)
        tags.push({ vi: d.tag.vi, en: d.tag.en })
      }
    }

    return {
      items: docs.map(serializeArticle),
      tags,
    }
  },

  async findById(id) {
    const doc = await NewsArticle.findOne({ id }).lean()
    if (!doc) return null
    return serializeArticle(doc)
  },

  async findMore(excludeId, limit = 3) {
    const docs = await NewsArticle.find({ id: { $ne: excludeId } })
      .sort({ sortOrder: 1 })
      .limit(limit)
      .lean()
    return docs.map(serializeArticle)
  },
}
