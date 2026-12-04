import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { mediaUrl } from '../utils/media'
import { useLang } from '../i18n/LanguageContext'
import { api } from '../services/api'
import ProductCard from '../components/ProductCard'
import SectionTitle from '../components/SectionTitle'
import NewsCard from '../components/NewsCard'
import HeroCinematic from '../components/HeroCinematic'
import OurWorks from '../components/OurWorks'
import CategoryShowcase from '../components/CategoryShowcase'
import { IconArrow } from '../components/Icons'

export default function Home() {
  const { t } = useLang()
  const [featured, setFeatured] = useState([])
  const [latestNews, setLatestNews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      api.getProducts({ featured: true, limit: 8 }, controller.signal),
      api.getNews({ limit: 3 }, controller.signal),
    ])
      .then(([prodRes, newsRes]) => {
        setFeatured(prodRes.items || [])
        setLatestNews(newsRes.items || [])
        setError(false)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(true)
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

  return (
    <>
      <HeroCinematic />

      <OurWorks />

      <section className="section">
        <div className="container">
          <SectionTitle eyebrow="Categories" title={t.home.catTitle} sub={t.home.catSub} />
          <CategoryShowcase />
        </div>
      </section>

      <section className="video-band">
        <video
          src={mediaUrl('/video/helmet-tech.mp4')}
          poster={mediaUrl('/video/helmet-tech-poster.webp')}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
      </section>

      <section className="section section--white">
        <div className="container">
          <SectionTitle eyebrow="Best of Seagull" title={t.home.featuredTitle} sub={t.home.featuredSub} />
          {loading ? (
            <p className="empty">{t.common.loading}</p>
          ) : error && featured.length === 0 ? (
            <p className="empty">{t.common.loadError}</p>
          ) : (
            <div className="product-grid">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
          <div className="center-row">
            <Link to="/san-pham" className="btn btn--outline">
              {t.common.viewAll} <IconArrow width={18} height={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container">
          <SectionTitle eyebrow="Journal" title={t.home.newsTitle} sub={t.home.newsSub} />
          {loading ? (
            <p className="empty">{t.common.loading}</p>
          ) : (
            <div className="news-grid">
              {latestNews.map((n, i) => (
                <NewsCard key={n.id} item={n} variant={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
