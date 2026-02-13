'use client'
import { useState, useEffect } from 'react'
import { Article, Category } from '@/lib/supabase'

const ADMIN_PASSWORD = 'Solcex@26$(p)'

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
  const [form, setForm] = useState({
    title: '', slug: '', excerpt: '', content: '', cover_image: '',
    category: '', tags: '', reading_time: 5, published: false, featured: false,
  })
  const [catForm, setCatForm] = useState({ name: '', slug: '', description: '', icon: '', sort_order: 0 })

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('academy_admin') === 'true') {
      setAuthenticated(true)
    }
  }, [])

  useEffect(() => {
    if (authenticated) { loadArticles(); loadCategories() }
  }, [authenticated])

  function login(e: React.FormEvent) {
    e.preventDefault()
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem('academy_admin', 'true')
      setAuthenticated(true)
    } else alert('Wrong password')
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
    setForm({
      title: a.title, slug: a.slug, excerpt: a.excerpt, content: a.content,
      cover_image: a.cover_image || '', category: a.category,
      tags: (a.tags || []).join(', '), reading_time: a.reading_time,
      published: a.published, featured: a.featured,
    })
    setEditing(a)
    setShowForm(true)
  }

  function newArticle() {
    setForm({ title: '', slug: '', excerpt: '', content: '', cover_image: '', category: categories[0]?.name || '', tags: '', reading_time: 5, published: false, featured: false })
    setEditing(null)
    setShowForm(true)
  }

  async function saveArticle(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const body = {
      ...form,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    }
    try {
      if (editing) {
        await fetch(`/api/admin/articles/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      } else {
        await fetch('/api/admin/articles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      }
      setShowForm(false)
      loadArticles()
    } catch (err) { alert('Error saving article') }
    setSaving(false)
  }

  async function deleteArticle(id: string) {
    if (!confirm('Delete this article?')) return
    await fetch(`/api/admin/articles/${id}`, { method: 'DELETE' })
    loadArticles()
  }

  async function generateArticle() {
    if (!genTopic.trim()) return
    setGenerating(true)
    try {
      const res = await fetch('/api/admin/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: genTopic }) })
      const d = await res.json()
      if (d.data) {
        setForm({
          title: d.data.title || '',
          slug: slugify(d.data.title || genTopic),
          excerpt: d.data.excerpt || '',
          content: d.data.content || '',
          cover_image: form.cover_image,
          category: d.data.category || categories[0]?.name || '',
          tags: (d.data.tags || []).join(', '),
          reading_time: d.data.reading_time || 5,
          published: false,
          featured: false,
        })
      } else alert('Generation failed: ' + (d.error || 'Unknown error'))
    } catch (err) { alert('AI generation failed') }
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
    } else {
      await fetch('/api/admin/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(catForm) })
    }
    setShowCatForm(false)
    setEditingCat(null)
    loadCategories()
  }

  async function deleteCategory(id: string) {
    if (!confirm('Delete this category?')) return
    await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' })
    loadCategories()
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <h1 className="text-2xl font-bold text-white mb-6 text-center">Admin Login</h1>
        <form onSubmit={login} className="space-y-4">
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-solcex-purple" />
          <button type="submit" className="w-full bg-solcex-purple hover:bg-solcex-purple-hover text-white py-3 rounded-lg transition font-medium">Login</button>
        </form>
      </div>
    )
  }

  const published = articles.filter(a => a.published).length
  const drafts = articles.length - published

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
        <button onClick={() => { sessionStorage.removeItem('academy_admin'); setAuthenticated(false) }} className="text-sm text-gray-400 hover:text-white">Logout</button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-8 border-b border-gray-800 pb-4">
        {(['dashboard', 'articles', 'categories'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === t ? 'bg-solcex-purple text-white' : 'text-gray-400 hover:text-white'}`}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Dashboard */}
      {tab === 'dashboard' && (
        <div className="grid md:grid-cols-4 gap-4">
          <div className="bg-dark-card border border-gray-800 rounded-xl p-6">
            <p className="text-gray-400 text-sm">Total Articles</p>
            <p className="text-3xl font-bold text-white mt-1">{articles.length}</p>
          </div>
          <div className="bg-dark-card border border-gray-800 rounded-xl p-6">
            <p className="text-gray-400 text-sm">Published</p>
            <p className="text-3xl font-bold text-green-400 mt-1">{published}</p>
          </div>
          <div className="bg-dark-card border border-gray-800 rounded-xl p-6">
            <p className="text-gray-400 text-sm">Drafts</p>
            <p className="text-3xl font-bold text-yellow-400 mt-1">{drafts}</p>
          </div>
          <div className="bg-dark-card border border-gray-800 rounded-xl p-6">
            <p className="text-gray-400 text-sm">Categories</p>
            <p className="text-3xl font-bold text-solcex-purple mt-1">{categories.length}</p>
          </div>
        </div>
      )}

      {/* Articles */}
      {tab === 'articles' && !showForm && (
        <div>
          <button onClick={newArticle} className="bg-solcex-purple hover:bg-solcex-purple-hover text-white px-4 py-2 rounded-lg mb-6 transition">+ New Article</button>
          <div className="space-y-3">
            {articles.map(a => (
              <div key={a.id} className="bg-dark-card border border-gray-800 rounded-lg p-4 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-medium truncate">{a.title}</h3>
                  <div className="flex gap-3 mt-1 text-sm">
                    <span className="text-gray-500">{a.category}</span>
                    <span className={a.published ? 'text-green-400' : 'text-yellow-400'}>{a.published ? 'Published' : 'Draft'}</span>
                    <span className="text-gray-500">{new Date(a.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => editArticle(a)} className="text-sm text-solcex-purple hover:text-white transition">Edit</button>
                  <button onClick={() => deleteArticle(a.id)} className="text-sm text-red-400 hover:text-red-300 transition">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Article Form */}
      {tab === 'articles' && showForm && (
        <div>
          <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-white mb-4 text-sm">← Back to articles</button>
          
          {/* AI Generator */}
          <div className="bg-dark-card border border-gray-800 rounded-xl p-4 mb-6">
            <h3 className="text-white font-medium mb-3">🤖 AI Article Generator</h3>
            <div className="flex gap-2">
              <input value={genTopic} onChange={e => setGenTopic(e.target.value)} placeholder="Enter a topic (e.g., 'What is Ethereum?')" className="flex-1 bg-dark-bg border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" />
              <button onClick={generateArticle} disabled={generating} className="bg-solcex-purple hover:bg-solcex-purple-hover text-white px-4 py-2 rounded-lg text-sm transition disabled:opacity-50">
                {generating ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>

          <form onSubmit={saveArticle} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Title</label>
                <input value={form.title} onChange={e => { setForm({ ...form, title: e.target.value, slug: editing ? form.slug : slugify(e.target.value) }) }} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" required />
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Slug</label>
                <input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" required />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Excerpt</label>
              <input value={form.excerpt} onChange={e => setForm({ ...form, excerpt: e.target.value })} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" />
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Content (Markdown)</label>
              <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={15} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple font-mono" />
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Cover Image URL</label>
                <input value={form.cover_image} onChange={e => setForm({ ...form, cover_image: e.target.value })} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" />
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Category</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple">
                  <option value="">Select...</option>
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Reading Time (min)</label>
                <input type="number" value={form.reading_time} onChange={e => setForm({ ...form, reading_time: parseInt(e.target.value) || 5 })} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Tags (comma separated)</label>
              <input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} className="w-full bg-dark-card border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" />
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })} className="rounded" /> Published
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input type="checkbox" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} className="rounded" /> Featured
              </label>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="bg-solcex-purple hover:bg-solcex-purple-hover text-white px-6 py-2 rounded-lg transition disabled:opacity-50">
                {saving ? 'Saving...' : editing ? 'Update Article' : 'Create Article'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="text-gray-400 hover:text-white px-6 py-2">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Categories */}
      {tab === 'categories' && (
        <div>
          <button onClick={() => { setCatForm({ name: '', slug: '', description: '', icon: '', sort_order: 0 }); setEditingCat(null); setShowCatForm(true) }} className="bg-solcex-purple hover:bg-solcex-purple-hover text-white px-4 py-2 rounded-lg mb-6 transition">+ New Category</button>
          
          {showCatForm && (
            <form onSubmit={saveCategory} className="bg-dark-card border border-gray-800 rounded-xl p-4 mb-6 space-y-3">
              <div className="grid md:grid-cols-3 gap-3">
                <input value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value, slug: editingCat ? catForm.slug : slugify(e.target.value) })} placeholder="Name" className="bg-dark-bg border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" required />
                <input value={catForm.slug} onChange={e => setCatForm({ ...catForm, slug: e.target.value })} placeholder="Slug" className="bg-dark-bg border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" required />
                <input value={catForm.icon} onChange={e => setCatForm({ ...catForm, icon: e.target.value })} placeholder="Icon (emoji)" className="bg-dark-bg border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" />
              </div>
              <input value={catForm.description} onChange={e => setCatForm({ ...catForm, description: e.target.value })} placeholder="Description" className="w-full bg-dark-bg border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-solcex-purple" />
              <div className="flex gap-3">
                <button type="submit" className="bg-solcex-purple hover:bg-solcex-purple-hover text-white px-4 py-2 rounded-lg text-sm transition">{editingCat ? 'Update' : 'Create'}</button>
                <button type="button" onClick={() => setShowCatForm(false)} className="text-gray-400 hover:text-white text-sm">Cancel</button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {categories.map(c => (
              <div key={c.id} className="bg-dark-card border border-gray-800 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <span className="mr-2">{c.icon}</span>
                  <span className="text-white font-medium">{c.name}</span>
                  <span className="text-gray-500 text-sm ml-3">{c.description}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => editCategory(c)} className="text-sm text-solcex-purple hover:text-white transition">Edit</button>
                  <button onClick={() => deleteCategory(c.id)} className="text-sm text-red-400 hover:text-red-300 transition">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
