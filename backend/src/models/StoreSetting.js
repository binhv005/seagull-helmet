import mongoose from 'mongoose'

const localizedTextSchema = new mongoose.Schema(
  {
    vi: { type: String, required: true },
    en: { type: String, required: true },
  },
  { _id: false }
)

const storeSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    name: { type: String, required: true },
    address: { type: String, required: true },
    contactPerson: { type: String, required: true },
    phone: { type: String, required: true },
    phoneRaw: { type: String, required: true },
    facebook: { type: String, default: '' },
    zalo: { type: String, default: '' },
    instagram: { type: String, default: '' },
    tiktok: { type: String, default: '' },
    mapLink: { type: String, default: '' },
    mapEmbed: { type: String, default: '' },
    hours: { type: localizedTextSchema, required: true },
  },
  {
    collection: 'store_settings',
    timestamps: true,
  }
)

export const StoreSetting = mongoose.models.StoreSetting || mongoose.model('StoreSetting', storeSettingSchema)
