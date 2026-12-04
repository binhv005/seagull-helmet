import { contactRepository } from '../repositories/contactRepository.js'

export const contactService = {
  createContact(payload) {
    return contactRepository.create({
      name: payload.name,
      phone: payload.phone,
      email: payload.email || '',
      topic: payload.topic,
      message: payload.message,
    })
  },
}
