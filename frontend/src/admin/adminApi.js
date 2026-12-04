const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const TOKEN_KEY = 'seagull_admin_token'

export class AdminApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore storage errors
  }
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    sp.set(k, String(v))
  }
  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

async function request(path, { method = 'GET', body, token } = {}) {
  const authToken = token !== undefined ? token : getStoredToken()
  const headers = { Accept: 'application/json' }
  if (authToken) headers.Authorization = `Bearer ${authToken}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(`${BASE_URL}/admin${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new AdminApiError(0, 'NETWORK_ERROR', 'Không thể kết nối máy chủ API.')
  }

  let payload = null
  try {
    payload = await res.json()
  } catch {
    payload = null
  }

  if (!res.ok || !payload?.success) {
    const err = payload?.error || {}
    throw new AdminApiError(
      res.status,
      err.code || 'API_ERROR',
      err.message || `Lỗi máy chủ (${res.status})`,
      err.details || []
    )
  }

  return payload.data
}

export const adminApi = {
  // Auth
  login: (body) => request('/auth/login', { method: 'POST', body, token: '' }),
  me: () => request('/auth/me'),
  changePassword: (body) => request('/auth/change-password', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Dashboard
  getDashboard: (days = 14) => request(`/dashboard${buildQuery({ days })}`),

  // Orders
  listOrders: (params) => request(`/orders${buildQuery(params)}`),
  getOrder: (id) => request(`/orders/${encodeURIComponent(id)}`),
  updateOrderStatus: (id, status) => request(`/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } }),
  deleteOrder: (id) => request(`/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Contacts
  listContacts: (params) => request(`/contacts${buildQuery(params)}`),
  updateContactStatus: (id, status) => request(`/contacts/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } }),
  deleteContact: (id) => request(`/contacts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Categories
  listCategories: () => request('/categories'),
  createCategory: (body) => request('/categories', { method: 'POST', body }),
  updateCategory: (id, body) => request(`/categories/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  deleteCategory: (id) => request(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Products
  listProducts: (params) => request(`/products${buildQuery(params)}`),
  getProduct: (id) => request(`/products/${encodeURIComponent(id)}`),
  createProduct: (body) => request('/products', { method: 'POST', body }),
  updateProduct: (id, body) => request(`/products/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  deleteProduct: (id) => request(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Collections
  listCollections: () => request('/collections'),
  createCollection: (body) => request('/collections', { method: 'POST', body }),
  updateCollection: (id, body) => request(`/collections/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  deleteCollection: (id) => request(`/collections/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // News
  listNews: (params) => request(`/news${buildQuery(params)}`),
  createNews: (body) => request('/news', { method: 'POST', body }),
  updateNews: (id, body) => request(`/news/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  deleteNews: (id) => request(`/news/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Store settings
  getStore: () => request('/store'),
  updateStore: (body) => request('/store', { method: 'PUT', body }),

  // Admin users
  listUsers: (params) => request(`/users${buildQuery(params)}`),
  getUser: (id) => request(`/users/${encodeURIComponent(id)}`),
  createUser: (body) => request('/users', { method: 'POST', body }),
  updateUser: (id, body) => request(`/users/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  resetUserPassword: (id, newPassword) => request(`/users/${encodeURIComponent(id)}/password`, { method: 'PATCH', body: { newPassword } }),
  deleteUser: (id) => request(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Audit logs
  listAuditLogs: (params) => request(`/audit-logs${buildQuery(params)}`),
}
