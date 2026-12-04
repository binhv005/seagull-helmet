import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from '../src/config/env.js'
import { configureCloudinary, isVideoPath } from '../src/config/cloudinary.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.resolve(__dirname, '../../frontend/public')
const MEDIA_DIRS = ['images', 'video']
const CONCURRENCY = 5

function collectFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectFiles(fullPath, results)
    } else if (entry.isFile()) {
      results.push(fullPath)
    }
  }
  return results
}

async function runPool(items, concurrency, worker) {
  let index = 0
  const results = []
  async function next() {
    while (index < items.length) {
      const current = index++
      results[current] = await worker(items[current], current)
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()))
  return results
}

async function main() {
  const cloudinary = configureCloudinary()
  const overwrite = process.argv.includes('--overwrite')
  const folderPrefix = env.cloudinary.folder.replace(/^\/+|\/+$/g, '')

  const files = MEDIA_DIRS.flatMap((sub) => collectFiles(path.join(PUBLIC_DIR, sub)))
  if (!files.length) {
    console.log('No media files found in:', PUBLIC_DIR)
    return
  }

  console.log(`Found ${files.length} media files. Uploading to Cloudinary folder "${folderPrefix}"...`)
  let uploaded = 0
  let failed = 0

  await runPool(files, CONCURRENCY, async (filePath) => {
    const relPosix = path.relative(PUBLIC_DIR, filePath).split(path.sep).join('/')
    const ext = path.extname(relPosix)
    const relNoExt = relPosix.slice(0, relPosix.length - ext.length)
    const publicId = folderPrefix ? `${folderPrefix}/${relNoExt}` : relNoExt
    const resourceType = isVideoPath(relPosix) ? 'video' : 'image'

    try {
      await cloudinary.uploader.upload(filePath, {
        public_id: publicId,
        resource_type: resourceType,
        overwrite,
        unique_filename: false,
      })
      uploaded++
      if (uploaded % 20 === 0 || uploaded === files.length) {
        console.log(`Progress: ${uploaded}/${files.length}`)
      }
    } catch (err) {
      failed++
      console.error(`Failed [${relPosix}]:`, err?.message || err)
    }
  })

  console.log(`Done! Uploaded: ${uploaded}, Failed: ${failed}`)
  if (failed > 0) process.exitCode = 1
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
