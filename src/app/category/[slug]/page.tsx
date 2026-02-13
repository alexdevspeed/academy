'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import ArticleCard from '@/components/ArticleCard'
import { Article, Category } from '@/lib/supabase'

export default function CategoryPage() {
  const params = useParams()
  const [articles, setArticles] = useState<Article[]>([])
  const [category, setCategory] = useState<Category | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!params.slug) return
    fetch('/api/categories').then(r => r.json()).then(d => {
      const cat = (d.data || []).find((c: Category) => c.slug === params.slug)
      setCategory(cat || null)
    })
    fetch(`/api/articles?category=${params.slug}`).then(r => r.json()).then(d => {
      setArticles(d.data || [])
      setLoading(false)
    })
  }, [params.slug])

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-white mb-2">{category?.name || (params.slug as string)}</h1>
        {category?.description && <p className="text-gray-400 text-lg">{category.description}</p>}
      </div>
      {loading ? (
        <p className="text-gray-500 text-center py-12">Loading...</p>
      ) : articles.length === 0 ? (
        <p className="text-gray-500 text-center py-12">No articles in this category yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map(a => <ArticleCard key={a.id} article={a} />)}
        </div>
      )}
    </div>
  )
}
