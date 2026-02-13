'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import ArticleCard from '@/components/ArticleCard'
import { Article, Category } from '@/lib/supabase'

const categoryIcons: Record<string, string> = {
  'Blockchain': '🔗',
  'Trading': '📈',
  'Security': '🔒',
  'DeFi': '🏦',
  'Guides': '📚',
  'Bitcoin': '₿',
}

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [featured, setFeatured] = useState<Article | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(d => setCategories(d.data || []))
    fetch('/api/articles?featured=true&limit=1').then(r => r.json()).then(d => {
      if (d.data?.[0]) setFeatured(d.data[0])
    })
    loadArticles(1)
  }, [])

  async function loadArticles(p: number) {
    setLoading(true)
    const res = await fetch(`/api/articles?page=${p}&limit=9`)
    const d = await res.json()
    if (p === 1) setArticles(d.data || [])
    else setArticles(prev => [...prev, ...(d.data || [])])
    setHasMore(d.hasMore || false)
    setPage(p)
    setLoading(false)
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (search.trim()) window.location.href = `/search?q=${encodeURIComponent(search)}`
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
            SolCex <span className="text-solcex-purple">Academy</span>
          </h1>
          <p className="text-xl text-gray-400 mb-8">Your gateway to understanding cryptocurrency, blockchain technology, and the future of finance.</p>
          <form onSubmit={handleSearch} className="max-w-xl mx-auto flex gap-2">
            <input
              type="text"
              placeholder="Search articles..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 bg-dark-card border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-solcex-purple"
            />
            <button type="submit" className="bg-solcex-purple hover:bg-solcex-purple-hover text-white px-6 py-3 rounded-lg transition font-medium">Search</button>
          </form>
        </div>
      </section>

      {/* Featured */}
      {featured && (
        <section className="max-w-7xl mx-auto px-4 mb-12">
          <Link href={`/article/${featured.slug}`} className="block bg-dark-card rounded-xl overflow-hidden border border-gray-800 hover:border-solcex-purple/50 transition md:flex">
            {featured.cover_image && (
              <div className="md:w-1/2">
                <img src={featured.cover_image} alt={featured.title} className="w-full h-64 md:h-full object-cover" />
              </div>
            )}
            <div className="p-8 md:w-1/2 flex flex-col justify-center">
              <span className="text-sm text-solcex-purple font-medium mb-2">⭐ Featured</span>
              <h2 className="text-2xl font-bold text-white mb-3">{featured.title}</h2>
              <p className="text-gray-400 mb-4">{featured.excerpt}</p>
              <span className="text-sm text-gray-500">{featured.reading_time} min read · {featured.category}</span>
            </div>
          </Link>
        </section>
      )}

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 mb-12">
        <div className="flex flex-wrap justify-center gap-4">
          {categories.map(cat => (
            <Link key={cat.id} href={`/category/${cat.slug}`} className="flex flex-col items-center gap-2 bg-dark-card border border-gray-800 hover:border-solcex-purple/50 rounded-xl px-6 py-4 transition min-w-[100px]">
              <span className="text-2xl">{cat.icon || categoryIcons[cat.name] || '📄'}</span>
              <span className="text-sm text-gray-300">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Articles Grid */}
      <section className="max-w-7xl mx-auto px-4">
        <h2 className="text-2xl font-bold text-white mb-6">Latest Articles</h2>
        {loading && articles.length === 0 ? (
          <p className="text-gray-500 text-center py-12">Loading...</p>
        ) : articles.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No articles yet. Check back soon!</p>
        ) : (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map(a => <ArticleCard key={a.id} article={a} />)}
            </div>
            {hasMore && (
              <div className="text-center mt-8">
                <button onClick={() => loadArticles(page + 1)} className="bg-dark-card border border-gray-700 hover:border-solcex-purple text-white px-8 py-3 rounded-lg transition">
                  Load More
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
