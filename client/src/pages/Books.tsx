import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2, BookOpen } from 'lucide-react'
import { z } from 'zod'
import { useAuth, api } from '../lib/auth'
import { toast } from 'sonner'

type Book = {
  id: string; title: string; author: string; isbn: string | null
  category: string | null; status: string; created_at: string
}

const bookSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  author: z.string().trim().min(1, 'Author is required').max(120),
  isbn: z.string().trim().max(20).optional().or(z.literal('')),
  category: z.string().trim().max(60).optional().or(z.literal('')),
  status: z.enum(['available', 'borrowed']),
})

type FormState = { title: string; author: string; isbn: string; category: string; status: 'available' | 'borrowed' }
const emptyForm: FormState = { title: '', author: '', isbn: '', category: '', status: 'available' }

export default function BooksPage() {
  const { token } = useAuth()
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Book | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchBooks = async () => {
    setLoading(true)
    try { setBooks(await api('/api/books', {}, token)) } catch (e: any) { toast.error(e.message) }
    setLoading(false)
  }

  useEffect(() => { fetchBooks() }, [])

  const openAdd = () => { setEditing(null); setForm(emptyForm); setErrors({}); setDialogOpen(true) }
  const openEdit = (b: Book) => {
    setEditing(b)
    setForm({ title: b.title, author: b.author, isbn: b.isbn ?? '', category: b.category ?? '', status: b.status === 'borrowed' ? 'borrowed' : 'available' })
    setErrors({}); setDialogOpen(true)
  }

  const handleSave = async () => {
    const result = bookSchema.safeParse(form)
    if (!result.success) {
      const fe: Record<string, string> = {}
      result.error.issues.forEach(i => { if (i.path[0]) fe[i.path[0] as string] = i.message })
      setErrors(fe); return
    }
    setSaving(true)
    const payload = { title: result.data.title, author: result.data.author, isbn: result.data.isbn || null, category: result.data.category || null, status: result.data.status }
    try {
      if (editing) {
        await api(`/api/books/${editing.id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token)
        toast.success('Book updated')
      } else {
        await api('/api/books', { method: 'POST', body: JSON.stringify(payload) }, token)
        toast.success('Book added')
      }
      setDialogOpen(false); fetchBooks()
    } catch (e: any) { toast.error(e.message) }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api(`/api/books/${deleteId}`, { method: 'DELETE' }, token)
      toast.success('Book deleted'); fetchBooks()
    } catch (e: any) { toast.error(e.message) }
    setDeleteId(null)
  }

  const filtered = books.filter(b => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || (b.isbn ?? '').toLowerCase().includes(q) || (b.category ?? '').toLowerCase().includes(q)
  })

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2"><BookOpen className="h-7 w-7 text-primary" />Books</h1>
          <p className="text-gray-500 mt-1">Manage the library's book catalog.</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-800 transition-colors">
          <Plus className="h-4 w-4" /> Add Book
        </button>
      </div>

      <input placeholder="Search by title, author, ISBN, or category..." value={search} onChange={e => setSearch(e.target.value)}
        className="max-w-md w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />

      <div className="border border-border rounded-lg bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border">
            <th className="text-left px-4 py-3 font-medium text-gray-500">Title</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Author</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">ISBN</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Category</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
            <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
          </tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="text-center text-gray-400 py-8">Loading...</td></tr>
              : filtered.length === 0 ? <tr><td colSpan={6} className="text-center text-gray-400 py-8">No books found.</td></tr>
              : filtered.map(book => (
                <tr key={book.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{book.title}</td>
                  <td className="px-4 py-3">{book.author}</td>
                  <td className="px-4 py-3 text-gray-400">{book.isbn || '—'}</td>
                  <td className="px-4 py-3 text-gray-400">{book.category || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${book.status === 'available' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                      {book.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEdit(book)} className="p-1 hover:bg-gray-100 rounded"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteId(book.id)} className="p-1 hover:bg-gray-100 rounded"><Trash2 className="h-4 w-4 text-red-500" /></button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Dialog */}
      {dialogOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">{editing ? 'Edit Book' : 'Add Book'}</h2>
            <div className="space-y-2">
              <label className="text-sm font-medium">Title *</label>
              <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              {errors.title && <p className="text-xs text-red-600">{errors.title}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Author *</label>
              <input value={form.author} onChange={e => setForm({ ...form, author: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              {errors.author && <p className="text-xs text-red-600">{errors.author}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">ISBN</label>
                <input value={form.isbn} onChange={e => setForm({ ...form, isbn: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option value="available">Available</option>
                <option value="borrowed">Borrowed</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setDialogOpen(false)} disabled={saving}
                className="px-4 py-2 border border-border rounded-md text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleSave} disabled={saving}
                className="px-4 py-2 bg-primary text-white rounded-md text-sm hover:bg-green-800 disabled:opacity-50">
                {saving ? 'Saving...' : editing ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold">Delete this book?</h2>
            <p className="text-sm text-gray-500">This action cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 border border-border rounded-md text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
