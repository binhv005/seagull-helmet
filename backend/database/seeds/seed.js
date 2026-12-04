import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import bcrypt from 'bcryptjs'
import { closeDb, connectDb } from '../../src/config/db.js'
import { env } from '../../src/config/env.js'
import { toCloudinaryUrl } from '../../src/config/cloudinary.js'
import { StoreSetting } from '../../src/models/StoreSetting.js'
import { Category } from '../../src/models/Category.js'
import { Product } from '../../src/models/Product.js'
import { Collection } from '../../src/models/Collection.js'
import { NewsArticle } from '../../src/models/NewsArticle.js'
import { AdminUser } from '../../src/models/AdminUser.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export function loadSeedData() {
  const raw = fs.readFileSync(path.join(__dirname, 'seedData.json'), 'utf8')
  return JSON.parse(raw)
}

export async function seedDatabase({ reset = false } = {}) {
  const data = loadSeedData()

  if (reset) {
    await Promise.all([
      StoreSetting.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Collection.deleteMany({}),
      NewsArticle.deleteMany({}),
    ])
  }

  // 1. Store settings
  await StoreSetting.findOneAndUpdate(
    { key: 'default' },
    {
      key: 'default',
      name: data.store.name,
      address: data.store.address,
      contactPerson: data.store.contactPerson,
      phone: data.store.phone,
      phoneRaw: data.store.phoneRaw,
      facebook: data.store.facebook || '',
      zalo: data.store.zalo || '',
      instagram: data.store.instagram || '',
      tiktok: data.store.tiktok || '',
      mapLink: data.store.mapLink || '',
      mapEmbed: data.store.mapEmbed || '',
      hours: {
        vi: data.store.hours.vi,
        en: data.store.hours.en,
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  )

  // 2. Categories
  await Category.bulkWrite(
    data.categories.map((c, idx) => ({
      updateOne: {
        filter: { id: c.id },
        update: {
          $set: {
            id: c.id,
            name: { vi: c.name.vi, en: c.name.en },
            image: toCloudinaryUrl(c.image),
            sortOrder: idx,
          },
        },
        upsert: true,
      },
    }))
  )

  // 3. Products (with embedded sizes & variants)
  await Product.bulkWrite(
    data.products.map((p, idx) => ({
      updateOne: {
        filter: { id: p.id },
        update: {
          $set: {
            id: p.id,
            sku: p.sku,
            category: p.category,
            price: p.price,
            badge: p.badge || null,
            featured: Boolean(p.featured),
            sizes: p.sizes || [],
            variants: (p.variants || []).map((v) => ({
              id: v.id,
              image: toCloudinaryUrl(v.image),
              color: { vi: v.color.vi, en: v.color.en },
              colorFamily: v.colorFamily,
            })),
            name: { vi: p.name.vi, en: p.name.en },
            short: { vi: p.short.vi, en: p.short.en },
            desc: { vi: p.desc.vi, en: p.desc.en },
            specs: {
              vi: p.specs.vi || [],
              en: p.specs.en || [],
            },
            sortOrder: idx,
          },
        },
        upsert: true,
      },
    }))
  )

  // 4. Collections
  await Collection.bulkWrite(
    data.collections.map((col, idx) => ({
      updateOne: {
        filter: { id: col.id },
        update: {
          $set: {
            id: col.id,
            product: col.product,
            cover: toCloudinaryUrl(col.cover),
            name: col.name,
            line: col.line,
            tagline: { vi: col.tagline.vi, en: col.tagline.en },
            story: { vi: col.story.vi, en: col.story.en },
            forWho: { vi: col.forWho.vi, en: col.forWho.en },
            gallery: (col.gallery || []).map((g) => ({ ...g, src: toCloudinaryUrl(g.src) })),
            sortOrder: idx,
          },
        },
        upsert: true,
      },
    }))
  )

  // 5. News articles
  await NewsArticle.bulkWrite(
    data.news.map((n, idx) => ({
      updateOne: {
        filter: { id: n.id },
        update: {
          $set: {
            id: n.id,
            cover: n.cover ? toCloudinaryUrl(n.cover) : null,
            date: n.date,
            helmets: (n.helmets || []).map((h) => toCloudinaryUrl(h)),
            featured: Boolean(n.featured),
            spotlight: Boolean(n.spotlight),
            tag: { vi: n.tag.vi, en: n.tag.en },
            title: { vi: n.title.vi, en: n.title.en },
            excerpt: { vi: n.excerpt.vi, en: n.excerpt.en },
            body: {
              vi: n.body.vi || [],
              en: n.body.en || [],
            },
            sortOrder: idx,
          },
        },
        upsert: true,
      },
    }))
  )

  // 6. Bootstrap initial Super Admin if no admin user exists
  const existingAdmins = await AdminUser.countDocuments()
  if (existingAdmins === 0) {
    const passwordHash = await bcrypt.hash(env.adminDefault.password, 10)
    await AdminUser.create({
      username: env.adminDefault.username.toLowerCase(),
      email: env.adminDefault.email.toLowerCase(),
      fullName: 'Seagull Super Admin',
      passwordHash,
      role: 'super_admin',
      isActive: true,
    })
  }

  return {
    categories: data.categories.length,
    products: data.products.length,
    collections: data.collections.length,
    news: data.news.length,
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const reset = process.argv.includes('--reset')
  try {
    await connectDb()
    const counts = await seedDatabase({ reset })
    console.log('MongoDB database seeded successfully:', counts)
  } finally {
    await closeDb()
  }
}
