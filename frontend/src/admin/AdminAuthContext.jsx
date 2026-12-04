import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { adminApi, getStoredToken, setStoredToken } from './adminApi'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toasts, setToasts] = useState([])

  const notify = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev, { id, type, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const refreshMe = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setAdmin(null)
      setLoading(false)
      return null
    }
    try {
      const me = await adminApi.me()
      setAdmin(me)
      return me
    } catch {
      setStoredToken('')
      setAdmin(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshMe()
  }, [refreshMe])

  const login = useCallback(async (username, password) => {
    const data = await adminApi.login({ username, password })
    setStoredToken(data.token)
    setAdmin(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await adminApi.logout()
    } catch {
      // ignore logout error if token already expired
    }
    setStoredToken('')
    setAdmin(null)
  }, [])

  const hasRole = useCallback(
    (...roles) => {
      if (!admin) return false
      return roles.includes(admin.role)
    },
    [admin]
  )

  return (
    <AdminAuthContext.Provider
      value={{ admin, loading, login, logout, refreshMe, hasRole, toasts, notify, dismissToast }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider')
  return ctx
}
