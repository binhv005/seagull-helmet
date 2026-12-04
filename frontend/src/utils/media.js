const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim()
const CLOUD_FOLDER = (import.meta.env.VITE_CLOUDINARY_FOLDER || 'seagull-helmet').replace(/^\/+|\/+$/g, '')

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(\?.*)?$/i

export function mediaUrl(path) {
  if (!path || typeof path !== 'string') return path
  if (/^https?:\/\//i.test(path)) return path
  if (!CLOUD_NAME) return path

  const cleanPath = path.replace(/^\/+/, '')
  const publicPath = CLOUD_FOLDER ? `${CLOUD_FOLDER}/${cleanPath}` : cleanPath
  const resourceType = VIDEO_EXT_RE.test(cleanPath) ? 'video' : 'image'
  const transforms = resourceType === 'video' ? 'q_auto' : 'f_auto,q_auto'

  return `https://res.cloudinary.com/${CLOUD_NAME}/${resourceType}/upload/${transforms}/${publicPath}`
}
