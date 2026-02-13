'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Article } from '@/lib/supabase'
import { markdownToHtml } from '@/lib/markdown'
import ArticleCard from '@/components/ArticleCard'

export default function ArticlePage() {
  const params = useParams()
  const [article, setArticle] = useState<Article | null>(null)
  const [related, setRelated] = useState<Article[]>([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!params.slug) return
    fetch(`/api/articles/${params.slug}`).then(r => r.json()).then(d => {
      setArticle(d.data)
      if (d.data?.category) {
        fetch(`/api/articles?category=${d.data.category}&limit=3`).then(r => r.json()).then(r => {
          setRelated((r.data || []).filter((a: Article) => a.slug !== params.slug).slice(0, 3))
        })
      }
    })
  }, [params.slug])

  if (!article) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-gray-500">Loading...</div>

  const contentHtml = markdownToHtml(article.content || '')
  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {article.cover_image && (
        <img src={article.cover_image} alt={article.title} className="w-full h-64 md:h-96 object-cover rounded-xl mb-8" />
      )}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <Link href={`/category/${article.category?.toLowerCase()}`} className="text-sm bg-solcex-purple/20 text-solcex-purple px-3 py-1 rounded">{article.category}</Link>
        <span className="text-sm text-gray-500">{article.reading_time} min read</span>
        <span className="text-sm text-gray-500">·</span>
        <span className="text-sm text-gray-500">{article.author}</span>
        <span className="text-sm text-gray-500">·</span>
        <span className="text-sm text-gray-500">{new Date(article.created_at).toLocaleDateString()}</span>
      </div>
      <h1 className="text-3xl md:text-4xl font-bold text-white mb-6">{article.title}</h1>
      
      {/* Share buttons */}
      <div className="flex items-center gap-3 mb-8 pb-8 border-b border-gray-800">
        <span className="text-sm text-gray-500">Share:</span>
        <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(article.title)}`} target="_blank" rel="noopener" className="text-sm bg-dark-card border border-gray-700 hover:border-gray-500 px-3 py-1.5 rounded transition text-gray-300">𝕏 Twitter</a>
        <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(article.title)}`} target="_blank" rel="noopener" className="text-sm bg-dark-card border border-gray-700 hover:border-gray-500 px-3 py-1.5 rounded transition text-gray-300">Telegram</a>
        <button onClick={() => { navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2000) }} className="text-sm bg-dark-card border border-gray-700 hover:border-gray-500 px-3 py-1.5 rounded transition text-gray-300">
          {copied ? '✓ Copied' : '🔗 Copy Link'}
        </button>
      </div>

      {/* Content */}
      <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: contentHtml }} />

      {/* Tags */}
      {article.tags && article.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-8 pt-8 border-t border-gray-800">
          {article.tags.map(tag => (
            <span key={tag} className="text-xs bg-dark-card border border-gray-700 px-3 py-1 rounded text-gray-400">#{tag}</span>
          ))}
        </div>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-12 pt-8 border-t border-gray-800">
          <h2 className="text-xl font-bold text-white mb-6">Related Articles</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {related.map(a => <ArticleCard key={a.id} article={a} />)}
          </div>
        </section>
      )}
    </div>
  )
}
