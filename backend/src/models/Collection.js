import mongoose from 'mongoose'

const collectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    product: { type: String, required: true, index: true },
    cover: { type: String, required: true },
    name: { type: String, required: true },
    line: { type: String, required: true },
    tagline: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    story: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    forWho: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    gallery: {
      type: [
        new mongoose.Schema(
          {
            src: { type: String, required: true },
            kind: { type: String, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    sortOrder: { type: Number, default: 0, index: true },
  },
  {
    collection: 'collections',
    timestamps: true,
  }
)

export const Collection = mongoose.models.Collection || mongoose.model('Collection', collectionSchema)
