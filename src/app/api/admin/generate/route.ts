import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { topic } = await req.json()
  if (!topic) return NextResponse.json({ error: 'Topic required' }, { status: 400 })

  const prompt = `Write a comprehensive educational article about "${topic}" for a crypto/blockchain academy website. 

Format your response as JSON with these fields:
- title: A catchy, informative title
- excerpt: A 1-2 sentence summary (max 200 chars)
- content: Full article in markdown format (at least 800 words, with headers, paragraphs, bullet points)
- tags: An array of 3-5 relevant tags (lowercase, single words or short phrases)
- category: One of: Blockchain, Trading, Security, DeFi, Guides, Bitcoin
- reading_time: Estimated reading time in minutes

The article should be educational, beginner-friendly but informative, and well-structured with clear sections.
Return ONLY valid JSON, no markdown code blocks.`

  try {
    const res = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        model: 'openai',
        jsonMode: true,
      }),
    })
    const text = await res.text()
    // Try to parse JSON from the response
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      // Try extracting JSON from potential markdown wrapping
      const match = text.match(/\{[\s\S]*\}/)
      if (match) parsed = JSON.parse(match[0])
      else throw new Error('Failed to parse AI response')
    }
    return NextResponse.json({ data: parsed })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'AI generation failed' }, { status: 500 })
  }
}
