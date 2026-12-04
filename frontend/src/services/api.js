const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError(0, 'NETWORK_ERROR', 'Không thể kết nối máy chủ. Vui lòng thử lại.')
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success) {
    const err = payload?.error || {}
    throw new ApiError(
      response.status,
      err.code || 'API_ERROR',
      err.message || `Request failed (${response.status})`,
      err.details || []
    )
  }

  return payload.data
}

function buildQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) {
      if (value.length > 0) search.set(key, value.join(','))
    } else {
      search.set(key, String(value))
    }
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export const api = {
  getStore: (signal) => request('/store', { signal }),
  getCategories: (signal) => request('/categories', { signal }),
  getProducts: (params = {}, signal) => request(`/products${buildQuery(params)}`, { signal }),
  getProduct: (id, signal) => request(`/products/${encodeURIComponent(id)}`, { signal }),
  getCollections: (signal) => request('/collections', { signal }),
  getNews: (params = {}, signal) => request(`/news${buildQuery(params)}`, { signal }),
  getNewsDetail: (id, signal) => request(`/news/${encodeURIComponent(id)}`, { signal }),
  createOrder: (body) => request('/orders', { method: 'POST', body }),
  createContact: (body) => request('/contacts', { method: 'POST', body }),
}
