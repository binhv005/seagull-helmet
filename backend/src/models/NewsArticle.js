import mongoose from 'mongoose'

const newsArticleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    cover: { type: String, default: null },
    date: { type: String, required: true, index: true },
    helmets: { type: [String], default: [] },
    featured: { type: Boolean, default: false },
    spotlight: { type: Boolean, default: false },
    tag: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    title: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    excerpt: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    body: {
      vi: { type: [String], default: [] },
      en: { type: [String], default: [] },
    },
    sortOrder: { type: Number, default: 0, index: true },
  },
  {
    collection: 'news_articles',
    timestamps: true,
  }
)

newsArticleSchema.index({ date: -1, sortOrder: 1 })
newsArticleSchema.index({ 'tag.en': 1 })

export const NewsArticle = mongoose.models.NewsArticle || mongoose.model('NewsArticle', newsArticleSchema)
