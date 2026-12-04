import mongoose from 'mongoose'

const categorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    image: { type: String, required: true },
    sortOrder: { type: Number, default: 0, index: true },
  },
  {
    collection: 'categories',
    timestamps: true,
  }
)

export const Category = mongoose.models.Category || mongoose.model('Category', categorySchema)
