import { v2 as cloudinary } from 'cloudinary'
import { env } from './env.js'

const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov', '.m4v'])

export function configureCloudinary() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Missing Cloudinary credentials. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env'
    )
  }
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  })
  return cloudinary
}

export function isVideoPath(mediaPath = '') {
  const lower = mediaPath.toLowerCase()
  for (const ext of VIDEO_EXTENSIONS) {
    if (lower.endsWith(ext)) return true
  }
  return false
}

export function toCloudinaryUrl(mediaPath) {
  if (!mediaPath || typeof mediaPath !== 'string') return mediaPath
  if (/^https?:\/\//i.test(mediaPath)) return mediaPath

  const cloudName = env.cloudinary.cloudName
  if (!cloudName) return mediaPath

  const cleanPath = mediaPath.replace(/^\/+/, '')
  const folder = env.cloudinary.folder.replace(/^\/+|\/+$/g, '')
  const publicPath = folder ? `${folder}/${cleanPath}` : cleanPath
  const resourceType = isVideoPath(cleanPath) ? 'video' : 'image'
  const transforms = resourceType === 'video' ? 'q_auto' : 'f_auto,q_auto'

  return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${transforms}/${publicPath}`
}

export { cloudinary }
