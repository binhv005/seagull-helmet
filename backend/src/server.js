import bcrypt from 'bcryptjs'
import { env } from './config/env.js'
import { closeDb, connectDb } from './config/db.js'
import { Product } from './models/Product.js'
import { AdminUser } from './models/AdminUser.js'
import { seedDatabase } from '../database/seeds/seed.js'
import { createApp } from './app.js'

async function bootstrapDatabase() {
  await connectDb(env.mongodbUri)
  const count = await Product.countDocuments()
  if (count === 0) {
    await seedDatabase()
  }

  const adminCount = await AdminUser.countDocuments()
  if (adminCount === 0) {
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
}

await bootstrapDatabase()

const app = createApp()
const server = app.listen(env.port, () => {
  console.log(`SEAGULL HELMETS API listening on http://localhost:${env.port}`)
})

const shutdown = (signal) => {
  console.log(`Received ${signal}, shutting down gracefully...`)
  server.close(async () => {
    await closeDb()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
