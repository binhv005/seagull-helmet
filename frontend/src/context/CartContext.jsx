import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'

const CartContext = createContext(null)

const readStored = () => {
  try {
    const items = JSON.parse(localStorage.getItem('cart') || '[]')
    return Array.isArray(items)
      ? items.filter((i) => i && typeof i.id === 'string' && Number.isInteger(i.qty) && i.qty > 0)
      : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStored)
  const [productMap, setProductMap] = useState(() => new Map())
  const [catalogLoaded, setCatalogLoaded] = useState(false)
  const [toast, setToast] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => setIsOpen(false), [])

  useEffect(() => {
    const controller = new AbortController()
    api
      .getProducts({ limit: 100 }, controller.signal)
      .then((res) => {
        const next = new Map()
        for (const p of res.items || []) next.set(p.id, p)
        setProductMap(next)
        setCatalogLoaded(true)
        setItems((prev) => prev.filter((i) => next.has(i.id)))
      })
      .catch(() => {
        /* keep stored items if network fails */
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('cart', JSON.stringify(items))
    } catch {
      /* storage unavailable */
    }
  }, [items])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(false), 2200)
    return () => clearTimeout(timer)
  }, [toast])

  const value = useMemo(() => {
    const key = (i) => `${i.id}__${i.variant || ''}__${i.size || ''}`
    const add = (id, variant, size, qty = 1, productObj = null) => {
      if (productObj) {
        setProductMap((prev) => {
          if (prev.has(productObj.id)) return prev
          const next = new Map(prev)
          next.set(productObj.id, productObj)
          return next
        })
      }
      const k = key({ id, variant, size })
      setItems((prev) => {
        const existing = prev.find((i) => key(i) === k)
        if (existing) return prev.map((i) => (i === existing ? { ...i, qty: Math.min(99, i.qty + qty) } : i))
        return [...prev, { id, variant, size, qty: Math.min(99, Math.max(1, qty)) }]
      })
      setToast(true)
    }
    const update = (line, qty) =>
      setItems((prev) => prev.map((i) => (key(i) === key(line) ? { ...i, qty: Math.min(99, Math.max(1, qty)) } : i)))
    const remove = (line) => setItems((prev) => prev.filter((i) => key(i) !== key(line)))
    const clear = () => setItems([])

    const lines = items
      .map((i) => {
        const product = productMap.get(i.id)
        if (!product) return null
        const variantData = product.variants.find((v) => v.id === i.variant) || product.variants[0]
        return { ...i, key: key(i), product, variantData }
      })
      .filter(Boolean)

    const count = items.reduce((s, i) => s + i.qty, 0)
    const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0)
    return { items: lines, add, update, remove, clear, count, subtotal, toast, isOpen, openCart, closeCart, catalogLoaded }
  }, [items, productMap, catalogLoaded, toast, isOpen, openCart, closeCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
