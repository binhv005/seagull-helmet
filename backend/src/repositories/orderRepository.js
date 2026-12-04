import { Order } from '../models/Order.js'

export const orderRepository = {
  async createOrder({ orderCode, customerName, customerPhone, customerAddress, note, subtotal, totalAmount, items }) {
    const doc = await Order.create({
      orderCode,
      customerName,
      customerPhone,
      customerAddress,
      note,
      subtotal,
      totalAmount,
      status: 'pending',
      items,
    })

    return {
      id: doc._id.toString(),
      orderCode: doc.orderCode,
      status: doc.status,
      customerName: doc.customerName,
      subtotal: doc.subtotal,
      totalAmount: doc.totalAmount,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      createdAt: doc.createdAt.toISOString(),
    }
  },
}
