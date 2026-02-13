'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import ArticleCard from '@/components/ArticleCard'
import { Article } from '@/lib/supabase'

function SearchContent() {
  const searchParams = useSearchParams()
  const q = searchParams.get('q') || ''
  const [articles, setArticles] = useState<Article[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!q) { setLoading(false); return }
    fetch(`/api/articles?search=${encodeURIComponent(q)}`).then(r => r.json()).then(d => {
      setArticles(d.data || [])
      setLoading(false)
    })
  }, [q])

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-white mb-2">Search Results</h1>
      <p className="text-gray-400 mb-8">Showing results for &ldquo;{q}&rdquo;</p>
      {loading ? (
        <p className="text-gray-500 text-center py-12">Searching...</p>
      ) : articles.length === 0 ? (
        <p className="text-gray-500 text-center py-12">No articles found.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map(a => <ArticleCard key={a.id} article={a} />)}
        </div>
      )}
    </div>
  )
}

export default function SearchPage() {
  return <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-gray-500">Loading...</div>}><SearchContent /></Suspense>
}
