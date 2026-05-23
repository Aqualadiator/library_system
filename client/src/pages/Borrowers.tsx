import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2, Users } from 'lucide-react'
import { z } from 'zod'
import { useAuth, api } from '../lib/auth'
import { toast } from 'sonner'

// OOP: Borrower class — Repository Pattern
class Borrower {
  constructor(
    public id: string, public fullName: string, public email: string,
    public phone: string | null, public createdAt: string
  ) {}
}

// Repository Pattern: abstracts all API queries for borrowers from the UI layer.
class BorrowerRepository {
  constructor(private token: string | null) {}
  async getAll(): Promise<Borrower[]> {
    const data = await api('/api/borrowers', {}, this.token)
    return data.map((r: any) => new Borrower(r.id, r.full_name, r.email, r.phone, r.created_at))
  }
  async create(p: { full_name: string; email: string; phone: string | null }) {
    return api('/api/borrowers', { method: 'POST', body: JSON.stringify(p) }, this.token)
  }
  async update(id: string, p: { full_name: string; email: string; phone: string | null }) {
    return api(`/api/borrowers/${id}`, { method: 'PATCH', body: JSON.stringify(p) }, this.token)
  }
  async delete(id: string) {
    return api(`/api/borrowers/${id}`, { method: 'DELETE' }, this.token)
  }
}

const borrowerSchema = z.object({
  full_name: z.string().trim().min(1, 'Full name is required').max(120),
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
})

type FormState = { full_name: string; email: string; phone: string }
const emptyForm: FormState = { full_name: '', email: '', phone: '' }

export default function BorrowersPage() {
  const { token } = useAuth()
  const repo = new BorrowerRepository(token)
  const [borrowers, setBorrowers] = useState<Borrower[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Borrower | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchBorrowers = async () => {
    setLoading(true)
    try { setBorrowers(await repo.getAll()) } catch (e: any) { toast.error(e.message) }
    setLoading(false)
  }

  useEffect(() => { fetchBorrowers() }, [])

  const openAdd = () => { setEditing(null); setForm(emptyForm); setErrors({}); setDialogOpen(true) }
  const openEdit = (b: Borrower) => {
    setEditing(b); setForm({ full_name: b.fullName, email: b.email, phone: b.phone ?? '' })
    setErrors({}); setDialogOpen(true)
  }

  const handleSave = async () => {
    const result = borrowerSchema.safeParse(form)
    if (!result.success) {
      const fe: Record<string, string> = {}
      result.error.issues.forEach(i => { if (i.path[0]) fe[i.path[0] as string] = i.message })
      setErrors(fe); return
    }
    setSaving(true)
    const payload = { full_name: result.data.full_name, email: result.data.email, phone: result.data.phone || null }
    try {
      if (editing) { await repo.update(editing.id, payload); toast.success('Borrower updated') }
      else { await repo.create(payload); toast.success('Borrower added') }
      setDialogOpen(false); fetchBorrowers()
    } catch (e: any) { toast.error(e.message) }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try { await repo.delete(deleteId); toast.success('Borrower deleted'); fetchBorrowers() }
    catch (e: any) { toast.error(e.message) }
    setDeleteId(null)
  }

  const filtered = borrowers.filter(b => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return b.fullName.toLowerCase().includes(q) || b.email.toLowerCase().includes(q) || (b.phone ?? '').toLowerCase().includes(q)
  })

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2"><Users className="h-7 w-7 text-primary" />Borrowers</h1>
          <p className="text-gray-500 mt-1">Manage library borrower records.</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-800 transition-colors">
          <Plus className="h-4 w-4" /> Add Borrower
        </button>
      </div>

      <input placeholder="Search by name, email, or phone..." value={search} onChange={e => setSearch(e.target.value)}
        className="max-w-md w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />

      <div className="border border-border rounded-lg bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border">
            <th className="text-left px-4 py-3 font-medium text-gray-500">Full Name</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Email</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Phone</th>
            <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
          </tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={4} className="text-center text-gray-400 py-8">Loading...</td></tr>
              : filtered.length === 0 ? <tr><td colSpan={4} className="text-center text-gray-400 py-8">No borrowers found.</td></tr>
              : filtered.map(b => (
                <tr key={b.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{b.fullName}</td>
                  <td className="px-4 py-3">{b.email}</td>
                  <td className="px-4 py-3 text-gray-400">{b.phone || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEdit(b)} className="p-1 hover:bg-gray-100 rounded"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteId(b.id)} className="p-1 hover:bg-gray-100 rounded"><Trash2 className="h-4 w-4 text-red-500" /></button>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {dialogOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">{editing ? 'Edit Borrower' : 'Add Borrower'}</h2>
            <div className="space-y-2">
              <label className="text-sm font-medium">Full Name *</label>
              <input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              {errors.full_name && <p className="text-xs text-red-600">{errors.full_name}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email *</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              {errors.email && <p className="text-xs text-red-600">{errors.email}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone</label>
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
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

      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold">Delete this borrower?</h2>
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
