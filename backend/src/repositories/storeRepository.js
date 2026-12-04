import { StoreSetting } from '../models/StoreSetting.js'

export const storeRepository = {
  async get() {
    const doc = await StoreSetting.findOne({ key: 'default' }).lean()
    if (!doc) return null
    return {
      name: doc.name,
      address: doc.address,
      contactPerson: doc.contactPerson,
      phone: doc.phone,
      phoneRaw: doc.phoneRaw,
      facebook: doc.facebook,
      zalo: doc.zalo,
      instagram: doc.instagram,
      tiktok: doc.tiktok,
      mapLink: doc.mapLink,
      mapEmbed: doc.mapEmbed,
      hours: {
        vi: doc.hours.vi,
        en: doc.hours.en,
      },
    }
  },
}
