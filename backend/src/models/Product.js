import mongoose from 'mongoose'

const VALID_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const VALID_COLOR_FAMILIES = ['black', 'white', 'silver', 'blue', 'green', 'red', 'pink', 'yellow', 'brown']

const productVariantSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    image: { type: String, required: true },
    color: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    colorFamily: {
      type: String,
      required: true,
      enum: VALID_COLOR_FAMILIES,
    },
  },
  { _id: false }
)

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    sku: { type: String, required: true },
    category: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0, index: true },
    badge: { type: String, enum: ['new', 'hot', null], default: null },
    featured: { type: Boolean, default: false, index: true },
    sizes: {
      type: [{ type: String, enum: VALID_SIZES }],
      default: [],
      index: true,
    },
    variants: {
      type: [productVariantSchema],
      default: [],
    },
    name: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    short: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    desc: {
      vi: { type: String, required: true },
      en: { type: String, required: true },
    },
    specs: {
      vi: { type: [String], default: [] },
      en: { type: [String], default: [] },
    },
    sortOrder: { type: Number, default: 0, index: true },
  },
  {
    collection: 'products',
    timestamps: true,
  }
)

productSchema.index({ 'variants.colorFamily': 1 })

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema)
