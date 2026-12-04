import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    variantId: { type: String, required: true },
    productNameVi: { type: String, required: true },
    productNameEn: { type: String, required: true },
    variantColorVi: { type: String, required: true },
    variantColorEn: { type: String, required: true },
    variantImage: { type: String, required: true },
    size: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true, index: true },
    customerAddress: { type: String, required: true },
    note: { type: String, default: '' },
    subtotal: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'],
      default: 'pending',
    },
    items: { type: [orderItemSchema], default: [] },
  },
  {
    collection: 'orders',
    timestamps: true,
  }
)

orderSchema.index({ createdAt: -1 })

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema)
