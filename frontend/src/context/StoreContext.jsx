import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'

const INITIAL_STORE = {
  name: 'SEAGULL HELMETS',
  address: '',
  contactPerson: '',
  phone: '',
  phoneRaw: '',
  facebook: '',
  zalo: '',
  instagram: '',
  tiktok: '',
  mapLink: '',
  mapEmbed: '',
  hours: { vi: '', en: '' },
}

const StoreContext = createContext({ store: INITIAL_STORE, loading: true, error: null })

export function StoreProvider({ children }) {
  const [store, setStore] = useState(INITIAL_STORE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    api
      .getStore(controller.signal)
      .then((data) => {
        setStore(data)
        setError(null)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err)
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

  return <StoreContext.Provider value={{ store, loading, error }}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
