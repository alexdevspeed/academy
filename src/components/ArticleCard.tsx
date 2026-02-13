import Link from 'next/link'
import { Article } from '@/lib/supabase'

export default function ArticleCard({ article }: { article: Article }) {
  return (
    <Link href={`/article/${article.slug}`} className="bg-dark-card rounded-xl overflow-hidden border border-gray-800 hover:border-solcex-purple/50 transition group">
      {article.cover_image && (
        <div className="aspect-video overflow-hidden">
          <img src={article.cover_image} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
        </div>
      )}
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs bg-solcex-purple/20 text-solcex-purple px-2 py-1 rounded">{article.category}</span>
          <span className="text-xs text-gray-500">{article.reading_time} min read</span>
        </div>
        <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-solcex-purple transition line-clamp-2">{article.title}</h3>
        <p className="text-sm text-gray-400 line-clamp-2">{article.excerpt}</p>
      </div>
    </Link>
  )
}
