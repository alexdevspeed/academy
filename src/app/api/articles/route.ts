import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const supabase = getServiceSupabase()
  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const category = searchParams.get('category')
  const search = searchParams.get('search')
  const featured = searchParams.get('featured')
  const offset = (page - 1) * limit

  let query = supabase.from('academy_articles').select('*').eq('published', true).order('created_at', { ascending: false })

  if (category) query = query.ilike('category', category)
  if (featured === 'true') query = query.eq('featured', true)
  if (search) query = query.or(`title.ilike.%${search}%,excerpt.ilike.%${search}%,content.ilike.%${search}%`)

  query = query.range(offset, offset + limit)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ data, hasMore: (data?.length || 0) > limit })
}
