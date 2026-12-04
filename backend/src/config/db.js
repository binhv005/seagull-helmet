import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDb(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  })
  return mongoose.connection
}

export async function closeDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export async function pingDb() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false
  }
  const result = await mongoose.connection.db.admin().ping()
  return Boolean(result && result.ok === 1)
}
