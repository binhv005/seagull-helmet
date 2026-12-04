import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LanguageContext'
import { api } from '../services/api'
import { mediaUrl } from '../utils/media'

const STEP_MS = 2000
const L = '/images/lifestyle/'

const STUDIO_SHOTS = [
  { id: 'full-face', src: mediaUrl(`${L}mood-full-face.webp`), title: 'Matte Black Racer', label: 'Full Face', to: '/san-pham?danh-muc=full-face' },
  { id: 'three-quarter', src: mediaUrl(`${L}mood-three-quarter.webp`), title: 'Vintage Pinstripe', label: '3/4', to: '/san-pham?danh-muc=three-quarter' },
  { id: 'open-face', src: mediaUrl(`${L}mood-open-face.webp`), title: 'Open Face Stripe', label: 'Open Face', to: '/san-pham?danh-muc=open-face' },
  { id: 'flame', src: mediaUrl(`${L}mood-large-size.webp`), title: 'Red Flame', label: 'Large Size', to: '/san-pham' },
]

// coverflow: the active card faces front, neighbours step back and turn away
export default function OurWorks() {
  const { t } = useLang()
  const [works, setWorks] = useState(STUDIO_SHOTS)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    api
      .getCollections(controller.signal)
      .then((collections) => {
        const mapped = (collections || []).map((c) => ({
          id: c.id,
          src: c.cover,
          title: c.name,
          label: c.line,
          to: `/lookbook#${c.id}`,
        }))
        if (mapped.length) {
          setWorks([...mapped, ...STUDIO_SHOTS])
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const n = works.length
  const half = Math.floor(n / 2)

  useEffect(() => {
    if (paused || n === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setActive((i) => (i + 1) % n), STEP_MS)
    return () => clearTimeout(timer)
  }, [active, paused, n])

  return (
    <section className="works" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="container works__head">
        <p>{t.home.worksText}</p>
        <h2>{t.home.worksTitle}</h2>
      </div>

      <div className="works__stage" aria-roledescription="carousel">
        {works.map((w, i) => {
          const offset = ((i - active + n + half) % n) - half
          const depth = Math.abs(offset)
          return (
            <Link
              key={w.id}
              to={w.to}
              className={`works__card ${offset === 0 ? 'is-active' : ''}`}
              style={{ '--o': offset, '--d': depth, zIndex: 10 - depth }}
              aria-hidden={depth > 2}
              tabIndex={depth > 2 ? -1 : 0}
              onClick={(e) => {
                // a side card first slides to the centre; the centre card follows its link
                if (offset !== 0) {
                  e.preventDefault()
                  setActive(i)
                }
              }}
            >
              <img src={w.src} alt={w.title} loading="lazy" />
              {offset === 0 && <span className="works__chip">{w.label}</span>}
              <span className="works__title">{w.title}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
