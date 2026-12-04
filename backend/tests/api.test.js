import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import mongoose from 'mongoose'

process.env.NODE_ENV = 'test'
process.env.MONGODB_URI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/seagull_helmets_test'

const { connectDb, closeDb } = await import('../src/config/db.js')
const { seedDatabase } = await import('../database/seeds/seed.js')
const { Order } = await import('../src/models/Order.js')
const { ContactMessage } = await import('../src/models/ContactMessage.js')
const { createApp } = await import('../src/app.js')

let app

before(async () => {
  await connectDb(process.env.MONGODB_URI)
  await mongoose.connection.dropDatabase()
  await seedDatabase()
  app = createApp()
})

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase()
  }
  await closeDb()
})

describe('SEAGULL HELMETS Backend API (MongoDB)', () => {
  it('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health').expect(200)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.status, 'ok')
    assert.equal(res.body.data.database, 'connected')
  })

  it('GET /api/store returns store configuration', async () => {
    const res = await request(app).get('/api/store').expect(200)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.name, 'SEAGULL HELMETS')
    assert.equal(res.body.data.phoneRaw, '0938810557')
    assert.ok(res.body.data.hours.vi)
    assert.ok(res.body.data.hours.en)
  })

  it('GET /api/categories returns 5 categories with computed stats', async () => {
    const res = await request(app).get('/api/categories').expect(200)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.length, 5)
    const fullFace = res.body.data.find((c) => c.id === 'full-face')
    assert.ok(fullFace)
    assert.equal(fullFace.productCount, 4)
    assert.ok(fullFace.minPrice > 0)
    assert.ok(fullFace.sizes.includes('M'))
  })

  it('GET /api/products supports pagination, search, filters, and sorting', async () => {
    const page1 = await request(app).get('/api/products?page=1&limit=9').expect(200)
    assert.equal(page1.body.data.items.length, 9)
    assert.equal(page1.body.data.pagination.total, 25)
    assert.equal(page1.body.data.pagination.totalPages, 3)

    const filtered = await request(app)
      .get('/api/products?category=full-face&colorFamily=black&sort=asc')
      .expect(200)
    assert.ok(filtered.body.data.items.length > 0)
    for (const p of filtered.body.data.items) {
      assert.equal(p.category, 'full-face')
      assert.ok(p.variants.some((v) => v.colorFamily === 'black'))
    }

    const searched = await request(app).get('/api/products?q=Mexican').expect(200)
    assert.equal(searched.body.data.items.length, 1)
    assert.equal(searched.body.data.items[0].id, 'tw-500tx-fc-mexican-butcher')

    const featured = await request(app).get('/api/products?featured=true&limit=8').expect(200)
    assert.ok(featured.body.data.items.length <= 8)
    assert.ok(featured.body.data.items.every((p) => p.featured === true))
  })

  it('GET /api/products returns 400 on invalid query bounds', async () => {
    const res = await request(app).get('/api/products?minPrice=2000000&maxPrice=500000').expect(400)
    assert.equal(res.body.success, false)
    assert.equal(res.body.error.code, 'VALIDATION_ERROR')
  })

  it('GET /api/products/:id returns detail, related, and spotlight or 404', async () => {
    const res = await request(app).get('/api/products/tw-786-city').expect(200)
    assert.equal(res.body.data.product.id, 'tw-786-city')
    assert.equal(res.body.data.category.id, 'three-quarter')
    assert.ok(Array.isArray(res.body.data.related))
    assert.ok(res.body.data.related.length <= 4)
    assert.ok(res.body.data.spotlight)

    const notFound = await request(app).get('/api/products/non-existent-helmet').expect(404)
    assert.equal(notFound.body.error.code, 'PRODUCT_NOT_FOUND')
  })

  it('GET /api/collections returns 4 lookbook collections', async () => {
    const res = await request(app).get('/api/collections').expect(200)
    assert.equal(res.body.data.length, 4)
    assert.ok(res.body.data[0].productDetail)
    assert.ok(Array.isArray(res.body.data[0].gallery))
  })

  it('GET /api/news and /api/news/:id return sorted articles and detail', async () => {
    const list = await request(app).get('/api/news').expect(200)
    assert.equal(list.body.data.items.length, 12)
    assert.ok(list.body.data.items[0].date >= list.body.data.items[1].date)
    assert.ok(list.body.data.tags.length >= 3)

    const guide = await request(app).get('/api/news?tag=Guide').expect(200)
    assert.ok(guide.body.data.items.every((n) => n.tag.en === 'Guide'))

    const detail = await request(app).get('/api/news/nhan-biet-mu-bao-hiem-chinh-hang').expect(200)
    assert.equal(detail.body.data.article.id, 'nhan-biet-mu-bao-hiem-chinh-hang')
    assert.equal(detail.body.data.more.length, 3)

    await request(app).get('/api/news/unknown-article').expect(404)
  })

  it('POST /api/orders validates input, calculates price server-side, and persists order', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({
        name: 'Nguyễn Văn An',
        phone: '0901234567',
        address: '68 Út Tịch, Tân Bình, TP.HCM',
        note: 'Giao giờ hành chính',
        items: [
          { productId: 'tw-786-city', variantId: 'basil-green', size: 'L', quantity: 2 },
          { productId: 'bubble-visor', variantId: 'bubble-visor', size: '', quantity: 1 },
        ],
      })
      .expect(201)

    assert.equal(res.body.success, true)
    assert.match(res.body.data.orderCode, /^SG-\d{8}-[A-F0-9]{4}$/)
    // 1,250,000 * 2 + 290,000 * 1 = 2,790,000
    assert.equal(res.body.data.totalAmount, 2790000)
    assert.equal(res.body.data.itemCount, 3)

    const dbOrder = await Order.findOne({ orderCode: res.body.data.orderCode }).lean()
    assert.ok(dbOrder)
    assert.equal(dbOrder.totalAmount, 2790000)
    assert.equal(dbOrder.items.length, 2)
  })

  it('POST /api/orders rejects invalid payloads, missing size, or unknown variant', async () => {
    await request(app)
      .post('/api/orders')
      .send({ name: '', phone: '123', address: 'x', items: [] })
      .expect(400)

    await request(app)
      .post('/api/orders')
      .send({
        name: 'Khách hàng',
        phone: '0901234567',
        address: '68 Út Tịch, TP.HCM',
        items: [{ productId: 'tw-786-city', variantId: 'basil-green', size: '', quantity: 1 }],
      })
      .expect(400)

    await request(app)
      .post('/api/orders')
      .send({
        name: 'Khách hàng',
        phone: '0901234567',
        address: '68 Út Tịch, TP.HCM',
        items: [{ productId: 'tw-786-city', variantId: 'nonexistent-color', size: 'L', quantity: 1 }],
      })
      .expect(404)
  })

  it('POST /api/contacts validates and persists contact inquiries', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .send({
        name: 'Trần Thị Bình',
        phone: '0912345678',
        email: '',
        topic: 'full-face',
        message: 'Cần tư vấn size mũ fullface cho vòng đầu 58cm.',
      })
      .expect(201)

    assert.equal(res.body.success, true)
    assert.equal(res.body.data.status, 'new')
    const saved = await ContactMessage.findById(res.body.data.id).lean()
    assert.ok(saved)
    assert.equal(saved.name, 'Trần Thị Bình')

    await request(app)
      .post('/api/contacts')
      .send({
        name: 'Bình',
        phone: '0912345678',
        email: 'invalid-email',
        topic: 'Khác',
        message: 'Test invalid email',
      })
      .expect(400)
  })

  it('returns 404 for unknown API endpoint and 400 for malformed JSON', async () => {
    await request(app).get('/api/does-not-exist').expect(404)
    await request(app)
      .post('/api/contacts')
      .set('Content-Type', 'application/json')
      .send('{ bad json')
      .expect(400)
  })
})
