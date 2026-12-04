import crypto from 'node:crypto'
import { productRepository } from '../repositories/productRepository.js'
import { orderRepository } from '../repositories/orderRepository.js'
import { AppError } from '../utils/AppError.js'

function generateOrderCode() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase()
  return `SG-${y}${m}${d}-${suffix}`
}

export const orderService = {
  async createOrder(payload) {
    const requestedIds = payload.items.map((i) => i.productId)
    const products = await productRepository.findByIds(requestedIds)
    const productMap = new Map(products.map((p) => [p.id, p]))

    // Merge duplicate (productId, variantId, size) lines safely while validating
    const resolvedItems = []
    let subtotal = 0

    for (const line of payload.items) {
      const product = productMap.get(line.productId)
      if (!product) {
        throw new AppError(404, 'PRODUCT_OR_VARIANT_NOT_FOUND', `Sản phẩm không tồn tại: ${line.productId}`)
      }

      const variant = product.variants.find((v) => v.id === line.variantId)
      if (!variant) {
        throw new AppError(
          404,
          'PRODUCT_OR_VARIANT_NOT_FOUND',
          `Biến thể màu "${line.variantId}" không tồn tại cho sản phẩm "${product.id}".`
        )
      }

      const normalizedSize = (line.size || '').trim()
      if (product.sizes.length > 0) {
        if (!normalizedSize || !product.sizes.includes(normalizedSize)) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            `Size "${normalizedSize || '(trống)'}" không hợp lệ cho sản phẩm "${product.name.vi}".`
          )
        }
      }

      const unitPrice = product.price
      const lineTotal = unitPrice * line.quantity
      subtotal += lineTotal

      resolvedItems.push({
        productId: product.id,
        variantId: variant.id,
        productNameVi: product.name.vi,
        productNameEn: product.name.en,
        variantColorVi: variant.color.vi,
        variantColorEn: variant.color.en,
        variantImage: variant.image,
        size: product.sizes.length > 0 ? normalizedSize : '',
        unitPrice,
        quantity: line.quantity,
        lineTotal,
      })
    }

    const orderCode = generateOrderCode()

    return orderRepository.createOrder({
      orderCode,
      customerName: payload.name,
      customerPhone: payload.phone,
      customerAddress: payload.address,
      note: payload.note || '',
      subtotal,
      totalAmount: subtotal,
      items: resolvedItems,
    })
  },
}
