import { NextRequest, NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  const supabase = getServiceSupabase()
  const { data, error } = await supabase.from('academy_articles').select('*').eq('slug', params.slug).single()
  if (error) return NextResponse.json({ error: error.message }, { status: 404 })
  return NextResponse.json({ data })
}
