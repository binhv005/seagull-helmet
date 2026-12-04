import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import mongoose from 'mongoose'

process.env.NODE_ENV = 'test'
process.env.MONGODB_URI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/seagull_helmets_admin_test'

const { connectDb, closeDb } = await import('../src/config/db.js')
const { env } = await import('../src/config/env.js')
const { seedDatabase } = await import('../database/seeds/seed.js')
const { createApp } = await import('../src/app.js')

let app
let superToken
let staffToken
let staffUserId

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

describe('SEAGULL HELMETS Admin API & RBAC', () => {
  it('rejects unauthenticated requests to /api/admin/*', async () => {
    await request(app).get('/api/admin/dashboard').expect(401)
    await request(app).get('/api/admin/orders').expect(401)
  })

  it('authenticates super_admin and rejects invalid credentials', async () => {
    await request(app)
      .post('/api/admin/auth/login')
      .send({ username: env.adminDefault.username, password: 'wrongpassword' })
      .expect(401)

    const loginRes = await request(app)
      .post('/api/admin/auth/login')
      .send({ username: env.adminDefault.username, password: env.adminDefault.password })
      .expect(200)

    assert.equal(loginRes.body.success, true)
    assert.ok(loginRes.body.data.token)
    assert.equal(loginRes.body.data.user.role, 'super_admin')
    superToken = loginRes.body.data.token

    const meRes = await request(app)
      .get('/api/admin/auth/me')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200)
    assert.equal(meRes.body.data.username, env.adminDefault.username)
  })

  it('returns real dashboard KPIs, series, and audit logs', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard?days=7')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200)

    assert.equal(res.body.data.kpis.totalProducts, 25)
    assert.equal(res.body.data.kpis.totalCategories, 5)
    assert.equal(res.body.data.series.length, 7)
    assert.ok(res.body.data.recentLogs.length >= 1)
  })

  it('manages admin users and enforces RBAC for staff role', async () => {
    const createRes = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        username: 'staff_tester',
        email: 'staff@seagullhelmets.vn',
        fullName: 'Nhân Viên Test',
        password: 'StaffPassword123',
        role: 'staff',
        isActive: true,
      })
      .expect(201)

    staffUserId = createRes.body.data.id

    const staffLogin = await request(app)
      .post('/api/admin/auth/login')
      .send({ username: 'staff_tester', password: 'StaffPassword123' })
      .expect(200)
    staffToken = staffLogin.body.data.token

    // Staff can read dashboard and orders
    await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${staffToken}`).expect(200)
    await request(app).get('/api/admin/orders').set('Authorization', `Bearer ${staffToken}`).expect(200)

    // Staff cannot access admin users, audit logs, store updates, or category creation
    await request(app).get('/api/admin/users').set('Authorization', `Bearer ${staffToken}`).expect(403)
    await request(app).get('/api/admin/audit-logs').set('Authorization', `Bearer ${staffToken}`).expect(403)
    await request(app)
      .post('/api/admin/categories')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ id: 'test-cat', name: { vi: 'Test', en: 'Test' }, image: '/images/logo.webp' })
      .expect(403)

    // Lock staff account -> subsequent requests blocked
    await request(app)
      .put(`/api/admin/users/${staffUserId}`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        email: 'staff@seagullhelmets.vn',
        fullName: 'Nhân Viên Test',
        role: 'staff',
        isActive: false,
      })
      .expect(200)

    await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${staffToken}`).expect(403)
  })

  it('performs CRUD on categories, products, news, and syncs store settings to public API', async () => {
    // Cannot delete category currently in use
    await request(app)
      .delete('/api/admin/categories/full-face')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(400)

    // Create, update, delete a new category
    await request(app)
      .post('/api/admin/categories')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ id: 'carbon-series', name: { vi: 'Dòng Carbon', en: 'Carbon Series' }, image: '/images/logo.webp', sortOrder: 10 })
      .expect(201)

    await request(app)
      .put('/api/admin/categories/carbon-series')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ name: { vi: 'Dòng Carbon Pro', en: 'Carbon Pro Series' }, image: '/images/logo.webp', sortOrder: 10 })
      .expect(200)

    // Create product in new category and verify public storefront endpoint returns it
    await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        id: 'sg-carbon-01',
        sku: 'SG-CB01',
        category: 'carbon-series',
        price: 3500000,
        badge: 'new',
        featured: true,
        sizes: ['M', 'L'],
        variants: [{ id: 'matte-carbon', image: '/images/logo.webp', color: { vi: 'Carbon mờ', en: 'Matte Carbon' }, colorFamily: 'black' }],
        name: { vi: 'Mũ Carbon SG-01', en: 'SG-01 Carbon Helmet' },
        short: { vi: 'Siêu nhẹ', en: 'Ultra light' },
        desc: { vi: 'Vỏ sợi carbon nguyên khối', en: 'Full carbon fiber shell' },
        specs: { vi: ['Trọng lượng 1100g'], en: ['Weight 1100g'] },
      })
      .expect(201)

    const pubProd = await request(app).get('/api/products/sg-carbon-01').expect(200)
    assert.equal(pubProd.body.data.product.price, 3500000)

    // Delete product then delete category
    await request(app)
      .delete('/api/admin/products/sg-carbon-01')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200)
    await request(app)
      .delete('/api/admin/categories/carbon-series')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200)

    // Update store settings and verify public /api/store reflects it
    const storeRes = await request(app).get('/api/admin/store').set('Authorization', `Bearer ${superToken}`).expect(200)
    await request(app)
      .put('/api/admin/store')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ ...storeRes.body.data, contactPerson: 'Admin Updated' })
      .expect(200)

    const pubStore = await request(app).get('/api/store').expect(200)
    assert.equal(pubStore.body.data.contactPerson, 'Admin Updated')
  })

  it('manages orders, contacts, and records audit logs', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .send({
        name: 'Khách Test Admin',
        phone: '0909888777',
        address: '68 Út Tịch, TP.HCM',
        items: [{ productId: 'tw-786-city', variantId: 'basil-green', size: 'L', quantity: 1 }],
      })
      .expect(201)

    const orderId = orderRes.body.data.id

    const updatedOrder = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ status: 'confirmed' })
      .expect(200)
    assert.equal(updatedOrder.body.data.status, 'confirmed')

    const contactRes = await request(app)
      .post('/api/contacts')
      .send({
        name: 'Người Liên Hệ Test',
        phone: '0911222333',
        topic: 'full-face',
        message: 'Cho mình hỏi size XL còn hàng không?',
      })
      .expect(201)

    const updatedContact = await request(app)
      .patch(`/api/admin/contacts/${contactRes.body.data.id}/status`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ status: 'resolved' })
      .expect(200)
    assert.equal(updatedContact.body.data.status, 'resolved')

    const logsRes = await request(app)
      .get('/api/admin/audit-logs?limit=20')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200)
    assert.ok(logsRes.body.data.items.length >= 5)
  })

  it('prevents query object injection, javascript: URLs, duplicate variants, and revokes JWT on logout', async () => {
    // BUG-001: query object injection -> 400
    await request(app)
      .get('/api/admin/orders?status[$ne]=cancelled')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(400)

    // BUG-004: javascript: URL in store settings -> 400
    const curStore = (await request(app).get('/api/admin/store').set('Authorization', `Bearer ${superToken}`)).body.data
    await request(app)
      .put('/api/admin/store')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ ...curStore, facebook: 'javascript:alert(1)' })
      .expect(400)

    // BUG-005: duplicate variant IDs -> 400
    await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        id: 'dup-var-test',
        sku: 'DUP-1',
        category: 'full-face',
        price: 1000000,
        sizes: ['M'],
        variants: [
          { id: 'same-id', image: '/images/logo.webp', color: { vi: 'Đen 1', en: 'Black 1' }, colorFamily: 'black' },
          { id: 'same-id', image: '/images/logo.webp', color: { vi: 'Đen 2', en: 'Black 2' }, colorFamily: 'black' },
        ],
        name: { vi: 'Dup', en: 'Dup' },
        short: { vi: 'Dup', en: 'Dup' },
        desc: { vi: 'Dup', en: 'Dup' },
      })
      .expect(400)

    // BUG-003: duplicate order line items merged into 1
    const dupOrder = await request(app)
      .post('/api/orders')
      .send({
        name: 'Khách Gộp Dòng',
        phone: '0901234567',
        address: '68 Út Tịch, TP.HCM',
        items: [
          { productId: 'tw-786-city', variantId: 'basil-green', size: 'L', quantity: 1 },
          { productId: 'tw-786-city', variantId: 'basil-green', size: 'L', quantity: 2 },
        ],
      })
      .expect(201)
    assert.equal(dupOrder.body.data.itemCount, 3)

    // BUG-002: logout revokes JWT immediately
    await request(app).post('/api/admin/auth/logout').set('Authorization', `Bearer ${superToken}`).expect(200)
    await request(app).get('/api/admin/auth/me').set('Authorization', `Bearer ${superToken}`).expect(401)
  })
})
