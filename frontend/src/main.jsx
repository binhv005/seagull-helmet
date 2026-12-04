import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { LanguageProvider } from './i18n/LanguageContext'
import { StoreProvider } from './context/StoreContext'
import { CartProvider } from './context/CartContext'
import { mediaUrl } from './utils/media'
import App from './App'
import './index.css'

const rootEl = document.documentElement
rootEl.style.setProperty('--bg-sun-blur', `url('${mediaUrl('/images/sun-blur.webp')}')`)
rootEl.style.setProperty('--bg-footer-top', `url('${mediaUrl('/images/footer-top.webp')}')`)

const faviconEl = document.querySelector('link[rel="icon"]')
if (faviconEl) {
  faviconEl.setAttribute('href', mediaUrl('/images/favicon.webp'))
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider>
        <StoreProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </StoreProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
)
