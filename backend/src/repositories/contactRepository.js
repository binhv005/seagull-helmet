import { ContactMessage } from '../models/ContactMessage.js'

export const contactRepository = {
  async create({ name, phone, email, topic, message }) {
    const doc = await ContactMessage.create({
      name,
      phone,
      email,
      topic,
      message,
      status: 'new',
    })

    return {
      id: doc._id.toString(),
      status: doc.status,
      createdAt: doc.createdAt.toISOString(),
    }
  },
}
