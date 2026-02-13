'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { Article, Category } from '@/lib/supabase'

const ADMIN_PASSWORD = 'Solcex@26$(p)'

// Simple markdown to HTML renderer
function renderMarkdown(md: string): string {
  if (!md) return ''
  let html = md
    // Code blocks
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre class="md-code-block"><code>$2</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>')
    // Images
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="md-img" />')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="md-link" target="_blank">$1</a>')
    // H3
    .replace(/^### (.+)$/gm, '<h3 class="md-h3">$1</h3>')
    // H2
    .replace(/^## (.+)$/gm, '<h2 class="md-h2">$1</h2>')
    // H1
    .replace(/^# (.+)$/gm, '<h1 class="md-h1">$1</h1>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    // Blockquote
    .replace(/^> (.+)$/gm, '<blockquote class="md-blockquote">$1</blockquote>')
    // HR
    .replace(/^---$/gm, '<hr class="md-hr" />')
    // Ordered list
    .replace(/^\d+\. (.+)$/gm, '<li class="md-oli">$1</li>')
    // Unordered list
    .replace(/^[-*] (.+)$/gm, '<li class="md-uli">$1</li>')
    // Paragraphs (lines that aren't already wrapped)
    .replace(/^(?!<[hbluoip]|<hr|<pre|<li|<blockquote)(.+)$/gm, '<p>$1</p>')
  // Wrap consecutive li items
  html = html.replace(/((?:<li class="md-oli">.+<\/li>\n?)+)/g, '<ol class="md-ol">$1</ol>')
  html = html.replace(/((?:<li class="md-uli">.+<\/li>\n?)+)/g, '<ul class="md-ul">$1</ul>')
  return html
}

// Toast notification system
function Toast({ toasts, removeToast }: { toasts: { id: number; message: string; type: string }[]; removeToast: (id: number) => void }) {
  return (
    <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} onClick={() => removeToast(t.id)} style={{
          padding: '12px 20px', borderRadius: 12, color: '#fff', fontSize: 14, fontWeight: 500,
          background: t.type === 'success' ? '#10b981' : t.type === 'error' ? '#ef4444' : '#E91E90',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)', cursor: 'pointer',
          animation: 'slideIn 0.3s ease', maxWidth: 350,
        }}>
          {t.type === 'success' ? '✅ ' : t.type === 'error' ? '❌ ' : '💡 '}{t.message}
        </div>
      ))}
    </div>
  )
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [tab, setTab] = useState<'dashboard' | 'articles' | 'categories'>('dashboard')
  const [articles, setArticles] = useState<Article[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [editing, setEditing] = useState<Article | null>(null)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [showCatForm, setShowCatForm] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [genTopic, setGenTopic] = useState('')
  const [saving, setSaving] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [toasts, setToasts] = useState<{ id: number; message: string; type: string }[]>([])
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all')
  const [filterCategory, setFilterCategory] = useState('')
  const [sortBy, setSortBy] = useState<'date' | 'title'>('date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [selectedArticles, setSelectedArticles] = useState<Set<string>>(new Set())
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [inlineEditCat, setInlineEditCat] = useState<string | null>(null)
  const [inlineEditName, setInlineEditName] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const toastId = useRef(0)

  const [form, setForm] = useState({
    title: '', slug: '', excerpt: '', content: '', cover_image: '',
    category: '', reading_time: 5, published: false, featured: false,
  })
  const [catForm, setCatForm] = useState({ name: '', slug: '', description: '', icon: '', sort_order: 0 })

  const toast = useCallback((message: string, type = 'success') => {
    const id = ++toastId.current
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500)
  }, [])

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // Unsaved changes warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) { e.preventDefault(); e.returnValue = '' }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [hasUnsavedChanges])

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('academy_admin') === 'true') {
      setAuthenticated(true)
    }
  }, [])

  useEffect(() => {
    if (authenticated) { loadArticles(); loadCategories() }
  }, [authenticated])

  // Auto reading time
  useEffect(() => {
    const words = form.content.trim().split(/\s+/).filter(Boolean).length
    const time = Math.max(1, Math.ceil(words / 200))
    setForm(prev => ({ ...prev, reading_time: time }))
  }, [form.content])

  function login(e: React.FormEvent) {
    e.preventDefault()
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem('academy_admin', 'true')
      setAuthenticated(true)
    } else toast('Wrong password', 'error')
  }

  async function loadArticles() {
    const res = await fetch('/api/admin/articles')
    const d = await res.json()
    setArticles(d.data || [])
  }

  async function loadCategories() {
    const res = await fetch('/api/admin/categories')
    const d = await res.json()
    setCategories(d.data || [])
  }

  function slugify(text: string) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  }

  function editArticle(a: Article) {
    const artTags = a.tags || []
    setTags(artTags)
    setForm({
      title: a.title, slug: a.slug, excerpt: a.excerpt, content: a.content,
      cover_image: a.cover_image || '', category: a.category,
      reading_time: a.reading_time, published: a.published, featured: a.featured,
    })
    setEditing(a)
    setShowForm(true)
    setTab('articles')
    setHasUnsavedChanges(false)
  }

  function newArticle() {
    setTags([])
    setForm({ title: '', slug: '', excerpt: '', content: '', cover_image: '', category: categories[0]?.name || '', reading_time: 5, published: false, featured: false })
    setEditing(null)
    setShowForm(true)
    setHasUnsavedChanges(false)
  }

  function updateForm(updates: Partial<typeof form>) {
    setForm(prev => ({ ...prev, ...updates }))
    setHasUnsavedChanges(true)
  }

  // Markdown toolbar insert
  function insertMarkdown(before: string, after: string = '', placeholder: string = '') {
    const ta = textareaRef.current
    if (!ta) return
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const selected = form.content.substring(start, end) || placeholder
    const newContent = form.content.substring(0, start) + before + selected + after + form.content.substring(end)
    updateForm({ content: newContent })
    setTimeout(() => {
      ta.focus()
      ta.selectionStart = start + before.length
      ta.selectionEnd = start + before.length + selected.length
    }, 0)
  }

  function addTag() {
    const t = tagInput.trim()
    if (t && !tags.includes(t)) {
      setTags([...tags, t])
      setHasUnsavedChanges(true)
    }
    setTagInput('')
  }

  function removeTag(tag: string) {
    setTags(tags.filter(t => t !== tag))
    setHasUnsavedChanges(true)
  }

  async function saveArticle(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const body = { ...form, tags }
    try {
      if (editing) {
        await fetch(`/api/admin/articles/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        toast('Article updated!')
      } else {
        await fetch('/api/admin/articles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        toast('Article created!')
      }
      setShowForm(false)
      setHasUnsavedChanges(false)
      loadArticles()
    } catch { toast('Error saving article', 'error') }
    setSaving(false)
  }

  async function deleteArticle(id: string) {
    if (!confirm('Delete this article?')) return
    await fetch(`/api/admin/articles/${id}`, { method: 'DELETE' })
    toast('Article deleted')
    loadArticles()
  }

  async function bulkAction(action: 'publish' | 'unpublish') {
    for (const id of Array.from(selectedArticles)) {
      const a = articles.find(x => x.id === id)
      if (a) {
        await fetch(`/api/admin/articles/${id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...a, published: action === 'publish', tags: a.tags || [] })
        })
      }
    }
    setSelectedArticles(new Set())
    toast(`${selectedArticles.size} articles ${action === 'publish' ? 'published' : 'unpublished'}`)
    loadArticles()
  }

  async function generateArticle() {
    if (!genTopic.trim()) return
    setGenerating(true)
    try {
      const res = await fetch('/api/admin/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: genTopic }) })
      const d = await res.json()
      if (d.data) {
        setTags(d.data.tags || [])
        updateForm({
          title: d.data.title || '', slug: slugify(d.data.title || genTopic),
          excerpt: d.data.excerpt || '', content: d.data.content || '',
          category: d.data.category || categories[0]?.name || '',
          published: false, featured: false,
        })
        toast('Article generated with AI! ✨')
      } else toast('Generation failed: ' + (d.error || 'Unknown error'), 'error')
    } catch { toast('AI generation failed', 'error') }
    setGenerating(false)
  }

  function editCategory(c: Category) {
    setCatForm({ name: c.name, slug: c.slug, description: c.description || '', icon: c.icon || '', sort_order: c.sort_order })
    setEditingCat(c)
    setShowCatForm(true)
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault()
    if (editingCat) {
      await fetch(`/api/admin/categories/${editingCat.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(catForm) })
      toast('Category updated')
    } else {
      await fetch('/api/admin/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(catForm) })
      toast('Category created')
    }
    setShowCatForm(false)
    setEditingCat(null)
    loadCategories()
  }

  async function deleteCategory(id: string) {
    if (!confirm('Delete this category?')) return
    await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' })
    toast('Category deleted')
    loadCategories()
  }

  async function moveCategoryOrder(cat: Category, direction: 'up' | 'down') {
    const sorted = [...categories].sort((a, b) => a.sort_order - b.sort_order)
    const idx = sorted.findIndex(c => c.id === cat.id)
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= sorted.length) return
    const other = sorted[swapIdx]
    await fetch(`/api/admin/categories/${cat.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cat, sort_order: other.sort_order }) })
    await fetch(`/api/admin/categories/${other.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...other, sort_order: cat.sort_order }) })
    toast('Reordered')
    loadCategories()
  }

  async function saveInlineCatName(cat: Category) {
    if (inlineEditName.trim() && inlineEditName !== cat.name) {
      await fetch(`/api/admin/categories/${cat.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cat, name: inlineEditName }) })
      toast('Category renamed')
      loadCategories()
    }
    setInlineEditCat(null)
  }

  const wordCount = form.content.trim().split(/\s+/).filter(Boolean).length

  // Filtered & sorted articles
  const filteredArticles = articles
    .filter(a => {
      if (searchQuery && !a.title.toLowerCase().includes(searchQuery.toLowerCase())) return false
      if (filterStatus === 'published' && !a.published) return false
      if (filterStatus === 'draft' && a.published) return false
      if (filterCategory && a.category !== filterCategory) return false
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'title') {
        const cmp = a.title.localeCompare(b.title)
        return sortDir === 'asc' ? cmp : -cmp
      }
      const cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      return sortDir === 'asc' ? cmp : -cmp
    })

  const recentArticles = [...articles].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5)
  const published = articles.filter(a => a.published).length
  const drafts = articles.length - published
  const featured = articles.filter(a => a.featured).length

  // ========== STYLES ==========
  const styles = `
    @keyframes slideIn { from { transform: translateX(100px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
    .anim-fade { animation: fadeIn 0.3s ease; }
    .md-h1 { font-size: 1.8em; font-weight: 700; margin: 16px 0 8px; color: #fff; }
    .md-h2 { font-size: 1.5em; font-weight: 700; margin: 14px 0 6px; color: #fff; }
    .md-h3 { font-size: 1.25em; font-weight: 600; margin: 12px 0 4px; color: #fff; }
    .md-code-block { background: #1a1a2e; padding: 16px; border-radius: 8px; overflow-x: auto; font-size: 13px; color: #e2e8f0; margin: 12px 0; }
    .md-inline-code { background: #1a1a2e; padding: 2px 6px; border-radius: 4px; font-size: 13px; color: #E91E90; }
    .md-img { max-width: 100%; border-radius: 8px; margin: 12px 0; }
    .md-link { color: #E91E90; text-decoration: underline; }
    .md-blockquote { border-left: 3px solid #E91E90; padding-left: 16px; color: #9ca3af; margin: 12px 0; font-style: italic; }
    .md-hr { border: none; border-top: 1px solid #374151; margin: 16px 0; }
    .md-ol { list-style: decimal; padding-left: 24px; margin: 8px 0; }
    .md-ul { list-style: disc; padding-left: 24px; margin: 8px 0; }
    .md-ol li, .md-ul li { color: #d1d5db; margin: 4px 0; }
    .md-preview p { color: #d1d5db; margin: 6px 0; line-height: 1.7; }
    .admin-input { width: 100%; background: #0f0f23; border: 1px solid #2d2d4a; border-radius: 10px; padding: 10px 14px; color: #fff; font-size: 14px; outline: none; transition: border 0.2s; }
    .admin-input:focus { border-color: #E91E90; box-shadow: 0 0 0 2px rgba(233,30,144,0.15); }
    .admin-btn { background: #E91E90; color: #fff; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 600; font-size: 14px; cursor: pointer; transition: all 0.2s; }
    .admin-btn:hover { background: #d4177f; transform: translateY(-1px); box-shadow: 0 4px 15px rgba(233,30,144,0.3); }
    .admin-btn:disabled { opacity: 0.5; transform: none; }
    .admin-btn-ghost { background: transparent; border: 1px solid #2d2d4a; color: #9ca3af; }
    .admin-btn-ghost:hover { border-color: #E91E90; color: #E91E90; background: rgba(233,30,144,0.05); }
    .admin-card { background: #12122a; border: 1px solid #1e1e3a; border-radius: 14px; padding: 20px; transition: all 0.2s; }
    .admin-card:hover { border-color: #2d2d4a; }
    .toolbar-btn { background: #1a1a2e; border: 1px solid #2d2d4a; color: #9ca3af; padding: 6px 10px; border-radius: 6px; font-size: 13px; cursor: pointer; transition: all 0.15s; min-width: 32px; }
    .toolbar-btn:hover { background: #E91E90; color: #fff; border-color: #E91E90; }
    .tag-chip { display: inline-flex; align-items: center; gap: 4px; background: rgba(233,30,144,0.15); color: #E91E90; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 500; }
    .tag-chip button { background: none; border: none; color: #E91E90; cursor: pointer; font-size: 14px; line-height: 1; padding: 0; opacity: 0.7; }
    .tag-chip button:hover { opacity: 1; }
    .stat-card { background: linear-gradient(135deg, #12122a 0%, #1a1a35 100%); border: 1px solid #1e1e3a; border-radius: 16px; padding: 24px; transition: all 0.3s; }
    .stat-card:hover { transform: translateY(-2px); box-shadow: 0 8px 30px rgba(0,0,0,0.3); border-color: #E91E90; }
    .checkbox-fancy { width: 18px; height: 18px; border-radius: 4px; border: 2px solid #2d2d4a; appearance: none; cursor: pointer; transition: all 0.15s; }
    .checkbox-fancy:checked { background: #E91E90; border-color: #E91E90; }
  `

  // ========== LOGIN ==========
  if (!authenticated) {
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: styles }} />
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0a0a1a' }}>
          <div className="anim-fade" style={{ width: '100%', maxWidth: 400, padding: '0 20px' }}>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
              <h1 style={{ fontSize: 24, fontWeight: 700, color: '#fff', margin: 0 }}>SolCex Academy</h1>
              <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Admin Panel</p>
            </div>
            <form onSubmit={login} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" className="admin-input" style={{ textAlign: 'center', padding: '14px' }} />
              <button type="submit" className="admin-btn" style={{ padding: 14 }}>Login</button>
            </form>
          </div>
        </div>
        <Toast toasts={toasts} removeToast={removeToast} />
      </>
    )
  }

  // ========== ARTICLE EDITOR (Fullscreen capable) ==========
  const editorContent = showForm && tab === 'articles' ? (
    <div className="anim-fade" style={fullscreen ? { position: 'fixed', inset: 0, zIndex: 1000, background: '#0a0a1a', overflow: 'auto', padding: 20 } : {}}>
      {/* Editor Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <button onClick={() => { if (hasUnsavedChanges && !confirm('You have unsaved changes. Leave?')) return; setShowForm(false); setHasUnsavedChanges(false); setFullscreen(false) }} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 14 }}>
          ← Back to articles
        </button>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ color: '#6b7280', fontSize: 12 }}>
            {wordCount} words · {form.reading_time} min read
          </span>
          <button onClick={() => setFullscreen(!fullscreen)} className="toolbar-btn" title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
            {fullscreen ? '⊡' : '⛶'}
          </button>
        </div>
      </div>

      {/* AI Generator */}
      <div className="admin-card" style={{ marginBottom: 16, padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span style={{ fontSize: 18 }}>🤖</span>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>AI Article Generator</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={genTopic} onChange={e => setGenTopic(e.target.value)} placeholder="Enter a topic (e.g., 'What is Ethereum?')" className="admin-input" onKeyDown={e => e.key === 'Enter' && generateArticle()} />
          <button onClick={generateArticle} disabled={generating} className="admin-btn" style={{ whiteSpace: 'nowrap' }}>
            {generating ? '⏳ Generating...' : '✨ Generate'}
          </button>
        </div>
      </div>

      <form onSubmit={saveArticle}>
        {/* Title & Slug */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>Title</label>
            <input value={form.title} onChange={e => updateForm({ title: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} className="admin-input" required />
          </div>
          <div>
            <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>Slug</label>
            <input value={form.slug} onChange={e => updateForm({ slug: e.target.value })} className="admin-input" required />
          </div>
        </div>

        {/* Excerpt */}
        <div style={{ marginBottom: 12 }}>
          <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>Excerpt</label>
          <input value={form.excerpt} onChange={e => updateForm({ excerpt: e.target.value })} className="admin-input" />
        </div>

        {/* Markdown Toolbar */}
        <div style={{ marginBottom: 4 }}>
          <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 6 }}>Content</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8, padding: '8px 10px', background: '#0f0f23', borderRadius: '10px 10px 0 0', border: '1px solid #2d2d4a', borderBottom: 'none' }}>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('**', '**', 'bold')} title="Bold"><b>B</b></button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('*', '*', 'italic')} title="Italic"><i>I</i></button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('\n## ', '\n', 'heading')} title="H2">H2</button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('\n### ', '\n', 'heading')} title="H3">H3</button>
            <span style={{ width: 1, background: '#2d2d4a', margin: '0 4px' }} />
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('[', '](url)', 'link text')} title="Link">🔗</button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('![alt](', ')', 'image-url')} title="Image">🖼️</button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('\n> ', '\n', 'quote')} title="Blockquote">❝</button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('\n```\n', '\n```\n', 'code')} title="Code Block">{'</>'}</button>
            <span style={{ width: 1, background: '#2d2d4a', margin: '0 4px' }} />
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('\n1. ', '\n', 'item')} title="Ordered List">1.</button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('\n- ', '\n', 'item')} title="Unordered List">•</button>
            <button type="button" className="toolbar-btn" onClick={() => insertMarkdown('\n---\n', '', '')} title="Horizontal Rule">―</button>
          </div>
        </div>

        {/* Editor + Preview Split */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, marginBottom: 12 }}>
          <textarea
            ref={textareaRef}
            value={form.content}
            onChange={e => updateForm({ content: e.target.value })}
            style={{
              width: '100%', minHeight: fullscreen ? 500 : 350, background: '#0f0f23',
              border: '1px solid #2d2d4a', borderRadius: '0 0 0 10px', padding: 14,
              color: '#e2e8f0', fontSize: 13, fontFamily: 'monospace', outline: 'none',
              resize: 'vertical', lineHeight: 1.6, borderRight: 'none',
            }}
          />
          <div className="md-preview" style={{
            width: '100%', minHeight: fullscreen ? 500 : 350, background: '#0d0d20',
            border: '1px solid #2d2d4a', borderRadius: '0 0 10px 0', padding: 14,
            color: '#d1d5db', fontSize: 14, overflow: 'auto', lineHeight: 1.6,
          }} dangerouslySetInnerHTML={{ __html: renderMarkdown(form.content) || '<p style="color:#4b5563;font-style:italic">Preview will appear here...</p>' }} />
        </div>

        {/* Cover Image + Category + Reading Time */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
          <div>
            <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>Cover Image URL</label>
            <input value={form.cover_image} onChange={e => updateForm({ cover_image: e.target.value })} className="admin-input" />
            {form.cover_image && (
              <div style={{ marginTop: 8, borderRadius: 8, overflow: 'hidden', border: '1px solid #2d2d4a', height: 80 }}>
                <img src={form.cover_image} alt="Cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => (e.currentTarget.style.display = 'none')} />
              </div>
            )}
          </div>
          <div>
            <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>Category</label>
            <select value={form.category} onChange={e => updateForm({ category: e.target.value })} className="admin-input">
              <option value="">Select...</option>
              {categories.map(c => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>Reading Time</label>
            <div className="admin-input" style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#9ca3af', cursor: 'default' }}>
              ⏱️ {form.reading_time} min ({wordCount} words)
            </div>
          </div>
        </div>

        {/* Tags */}
        <div style={{ marginBottom: 12 }}>
          <label style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>Tags</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', padding: '8px 12px', background: '#0f0f23', border: '1px solid #2d2d4a', borderRadius: 10, minHeight: 42 }}>
            {tags.map(t => (
              <span key={t} className="tag-chip">{t}<button type="button" onClick={() => removeTag(t)}>×</button></span>
            ))}
            <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } if (e.key === ',' && tagInput.trim()) { e.preventDefault(); addTag() } }} placeholder={tags.length ? '' : 'Add tags...'} style={{ background: 'none', border: 'none', color: '#fff', outline: 'none', fontSize: 13, flex: 1, minWidth: 80 }} />
          </div>
        </div>

        {/* Options */}
        <div style={{ display: 'flex', gap: 20, marginBottom: 16, alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#d1d5db', fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" className="checkbox-fancy" checked={form.published} onChange={e => updateForm({ published: e.target.checked })} />
            Published
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#d1d5db', fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" className="checkbox-fancy" checked={form.featured} onChange={e => updateForm({ featured: e.target.checked })} />
            ⭐ Featured
          </label>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" disabled={saving} className="admin-btn">
            {saving ? '💾 Saving...' : editing ? '💾 Update Article' : '🚀 Create Article'}
          </button>
          <button type="button" onClick={() => { if (hasUnsavedChanges && !confirm('Discard changes?')) return; setShowForm(false); setHasUnsavedChanges(false); setFullscreen(false) }} className="admin-btn admin-btn-ghost">
            Cancel
          </button>
        </div>
      </form>
    </div>
  ) : null

  // ========== MAIN LAYOUT ==========
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <Toast toasts={toasts} removeToast={removeToast} />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px', minHeight: '100vh' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 28 }}>📚</span>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: '#fff', margin: 0, lineHeight: 1.2 }}>SolCex Academy</h1>
              <p style={{ color: '#6b7280', fontSize: 12, margin: 0 }}>Admin Panel</p>
            </div>
          </div>
          <button onClick={() => { sessionStorage.removeItem('academy_admin'); setAuthenticated(false) }}
            style={{ background: 'none', border: '1px solid #2d2d4a', color: '#9ca3af', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 13, transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#ef4444'; e.currentTarget.style.color = '#ef4444' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#2d2d4a'; e.currentTarget.style.color = '#9ca3af' }}>
            Logout
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: '#12122a', padding: 4, borderRadius: 12, width: 'fit-content' }}>
          {([
            { key: 'dashboard', icon: '📊', label: 'Dashboard' },
            { key: 'articles', icon: '📝', label: 'Articles' },
            { key: 'categories', icon: '📁', label: 'Categories' },
          ] as const).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{
                padding: '10px 20px', borderRadius: 10, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
                transition: 'all 0.2s',
                background: tab === t.key ? '#E91E90' : 'transparent',
                color: tab === t.key ? '#fff' : '#6b7280',
              }}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Dashboard Tab */}
        {tab === 'dashboard' && (
          <div className="anim-fade">
            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
              {[
                { label: 'Total Articles', value: articles.length, icon: '📄', color: '#E91E90' },
                { label: 'Published', value: published, icon: '✅', color: '#10b981' },
                { label: 'Drafts', value: drafts, icon: '📝', color: '#f59e0b' },
                { label: 'Categories', value: categories.length, icon: '📁', color: '#8b5cf6' },
              ].map(s => (
                <div key={s.label} className="stat-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <p style={{ color: '#6b7280', fontSize: 12, fontWeight: 500, margin: 0 }}>{s.label}</p>
                      <p style={{ fontSize: 32, fontWeight: 700, color: s.color, margin: '8px 0 0' }}>{s.value}</p>
                    </div>
                    <span style={{ fontSize: 28, opacity: 0.8 }}>{s.icon}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Actions + Recent Articles */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16 }}>
              <div className="admin-card">
                <h3 style={{ color: '#fff', fontWeight: 600, fontSize: 15, margin: '0 0 16px' }}>⚡ Quick Actions</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button onClick={() => { newArticle(); setTab('articles') }} className="admin-btn" style={{ width: '100%', textAlign: 'left', padding: '12px 16px' }}>
                    📝 New Article
                  </button>
                  <button onClick={() => { newArticle(); setTab('articles') }} className="admin-btn admin-btn-ghost" style={{ width: '100%', textAlign: 'left', padding: '12px 16px' }}>
                    🤖 Generate with AI
                  </button>
                  <button onClick={() => setTab('categories')} className="admin-btn admin-btn-ghost" style={{ width: '100%', textAlign: 'left', padding: '12px 16px' }}>
                    📁 Manage Categories
                  </button>
                </div>
              </div>
              <div className="admin-card">
                <h3 style={{ color: '#fff', fontWeight: 600, fontSize: 15, margin: '0 0 16px' }}>🕐 Recent Articles</h3>
                {recentArticles.length === 0 ? (
                  <p style={{ color: '#6b7280', fontSize: 13 }}>No articles yet. Create your first one!</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {recentArticles.map(a => (
                      <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#0f0f23', borderRadius: 10 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ color: '#fff', fontSize: 13, fontWeight: 500 }}>{a.title}</span>
                          <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                            <span style={{ fontSize: 11, color: a.published ? '#10b981' : '#f59e0b' }}>{a.published ? '● Published' : '● Draft'}</span>
                            <span style={{ fontSize: 11, color: '#4b5563' }}>{new Date(a.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <button onClick={() => editArticle(a)} style={{ background: 'none', border: 'none', color: '#E91E90', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>Edit →</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Articles Tab */}
        {tab === 'articles' && !showForm && (
          <div className="anim-fade">
            {/* Actions Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <button onClick={newArticle} className="admin-btn">+ New Article</button>
              {selectedArticles.size > 0 && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ color: '#9ca3af', fontSize: 13 }}>{selectedArticles.size} selected</span>
                  <button onClick={() => bulkAction('publish')} className="admin-btn" style={{ padding: '6px 14px', fontSize: 12 }}>Publish</button>
                  <button onClick={() => bulkAction('unpublish')} className="admin-btn admin-btn-ghost" style={{ padding: '6px 14px', fontSize: 12 }}>Unpublish</button>
                </div>
              )}
            </div>

            {/* Search & Filter */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="🔍 Search articles..." className="admin-input" style={{ maxWidth: 280 }} />
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as typeof filterStatus)} className="admin-input" style={{ maxWidth: 140 }}>
                <option value="all">All Status</option>
                <option value="published">Published</option>
                <option value="draft">Drafts</option>
              </select>
              <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="admin-input" style={{ maxWidth: 160 }}>
                <option value="">All Categories</option>
                {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              <select value={`${sortBy}-${sortDir}`} onChange={e => { const [s, d] = e.target.value.split('-'); setSortBy(s as 'date' | 'title'); setSortDir(d as 'asc' | 'desc') }} className="admin-input" style={{ maxWidth: 160 }}>
                <option value="date-desc">Newest first</option>
                <option value="date-asc">Oldest first</option>
                <option value="title-asc">Title A-Z</option>
                <option value="title-desc">Title Z-A</option>
              </select>
            </div>

            {/* Article List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredArticles.map(a => (
                <div key={a.id} className="admin-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <input type="checkbox" className="checkbox-fancy" checked={selectedArticles.has(a.id)} onChange={e => {
                    const s = new Set(selectedArticles)
                    e.target.checked ? s.add(a.id) : s.delete(a.id)
                    setSelectedArticles(s)
                  }} />
                  {a.cover_image && (
                    <div style={{ width: 56, height: 40, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
                      <img src={a.cover_image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => (e.currentTarget.parentElement!.style.display = 'none')} />
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ color: '#fff', fontSize: 14, fontWeight: 600, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</h3>
                    <div style={{ display: 'flex', gap: 10, marginTop: 4, alignItems: 'center' }}>
                      <span style={{ color: '#6b7280', fontSize: 11 }}>{a.category}</span>
                      <span style={{ fontSize: 11, color: a.published ? '#10b981' : '#f59e0b', fontWeight: 500 }}>
                        {a.published ? '● Published' : '● Draft'}
                      </span>
                      {a.featured && <span style={{ fontSize: 10, color: '#E91E90' }}>⭐ Featured</span>}
                      <span style={{ color: '#4b5563', fontSize: 11 }}>{new Date(a.created_at).toLocaleDateString()}</span>
                      <span style={{ color: '#4b5563', fontSize: 11 }}>{a.reading_time}min</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => editArticle(a)} style={{ background: 'none', border: '1px solid #2d2d4a', color: '#E91E90', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 500, transition: 'all 0.15s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#E91E90'; e.currentTarget.style.color = '#fff' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#E91E90' }}>
                      Edit
                    </button>
                    <button onClick={() => deleteArticle(a.id)} style={{ background: 'none', border: '1px solid #2d2d4a', color: '#ef4444', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 500, transition: 'all 0.15s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#fff' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#ef4444' }}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {filteredArticles.length === 0 && (
                <div style={{ textAlign: 'center', padding: 40, color: '#4b5563' }}>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>📭</div>
                  <p>No articles found</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Article Editor */}
        {editorContent}

        {/* Categories Tab */}
        {tab === 'categories' && (
          <div className="anim-fade">
            <button onClick={() => { setCatForm({ name: '', slug: '', description: '', icon: '', sort_order: categories.length }); setEditingCat(null); setShowCatForm(true) }} className="admin-btn" style={{ marginBottom: 16 }}>+ New Category</button>

            {showCatForm && (
              <form onSubmit={saveCategory} className="admin-card" style={{ marginBottom: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, marginBottom: 10 }}>
                  <input value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value, slug: editingCat ? catForm.slug : slugify(e.target.value) })} placeholder="Name" className="admin-input" required />
                  <input value={catForm.slug} onChange={e => setCatForm({ ...catForm, slug: e.target.value })} placeholder="Slug" className="admin-input" required />
                  <input value={catForm.icon} onChange={e => setCatForm({ ...catForm, icon: e.target.value })} placeholder="Icon" className="admin-input" style={{ width: 60 }} />
                </div>
                <input value={catForm.description} onChange={e => setCatForm({ ...catForm, description: e.target.value })} placeholder="Description" className="admin-input" style={{ marginBottom: 10 }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" className="admin-btn">{editingCat ? 'Update' : 'Create'}</button>
                  <button type="button" onClick={() => setShowCatForm(false)} className="admin-btn admin-btn-ghost">Cancel</button>
                </div>
              </form>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...categories].sort((a, b) => a.sort_order - b.sort_order).map((c, i) => {
                const count = articles.filter(a => a.category === c.name).length
                return (
                  <div key={c.id} className="admin-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                    {/* Reorder buttons */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <button onClick={() => moveCategoryOrder(c, 'up')} style={{ background: 'none', border: 'none', color: i === 0 ? '#1e1e3a' : '#6b7280', cursor: i === 0 ? 'default' : 'pointer', fontSize: 12, padding: 2 }}>▲</button>
                      <button onClick={() => moveCategoryOrder(c, 'down')} style={{ background: 'none', border: 'none', color: i === categories.length - 1 ? '#1e1e3a' : '#6b7280', cursor: i === categories.length - 1 ? 'default' : 'pointer', fontSize: 12, padding: 2 }}>▼</button>
                    </div>
                    <span style={{ fontSize: 22 }}>{c.icon || '📂'}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {inlineEditCat === c.id ? (
                        <input value={inlineEditName} onChange={e => setInlineEditName(e.target.value)} onBlur={() => saveInlineCatName(c)} onKeyDown={e => { if (e.key === 'Enter') saveInlineCatName(c); if (e.key === 'Escape') setInlineEditCat(null) }} className="admin-input" style={{ padding: '4px 8px', fontSize: 14 }} autoFocus />
                      ) : (
                        <span style={{ color: '#fff', fontWeight: 600, fontSize: 14, cursor: 'pointer' }} onDoubleClick={() => { setInlineEditCat(c.id); setInlineEditName(c.name) }}>{c.name}</span>
                      )}
                      <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                        <span style={{ fontSize: 11, color: '#6b7280' }}>{c.description}</span>
                        <span style={{ fontSize: 11, color: '#E91E90', fontWeight: 500 }}>{count} article{count !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => editCategory(c)} style={{ background: 'none', border: '1px solid #2d2d4a', color: '#E91E90', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12 }}>Edit</button>
                      <button onClick={() => deleteCategory(c.id)} style={{ background: 'none', border: '1px solid #2d2d4a', color: '#ef4444', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12 }}>Delete</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
