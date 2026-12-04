import { contactService } from '../services/contactService.js'
import { sendSuccess } from '../utils/response.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const contactController = {
  createContact: asyncHandler(async (req, res) => {
    const contact = await contactService.createContact(req.body)
    return sendSuccess(res, contact, 201)
  }),
}
