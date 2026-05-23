import { useEffect, useState } from 'react'
import { Plus, ArrowLeftRight, CheckCheck } from 'lucide-react'
import { z } from 'zod'
import { useAuth, api } from '../lib/auth'
import { toast } from 'sonner'

// OOP: Base class with inheritance for IT 106 requirement
class LibraryRecord {
  constructor(public id: string, public createdAt: string) {}
  getFormattedDate(): string { return new Date(this.createdAt).toLocaleDateString() }
}

// Transaction extends LibraryRecord — demonstrates inheritance
class Transaction extends LibraryRecord {
  constructor(
    id: string, createdAt: string,
    public bookId: string, public borrowerId: string,
    public bookTitle: string, public borrowerName: string,
    public borrowDate: string, public dueDate: string,
    public returnDate: string | null, public status: string
  ) { super(id, createdAt) }
  isOverdue(): boolean {
    if (this.status === 'returned') return false
    return new Date(this.dueDate) < new Date()
  }
}

// Repository Pattern: abstracts all API queries for transactions from the UI layer.
class TransactionRepository {
  constructor(private token: string | null) {}
  async getAll(): Promise<Transaction[]> {
    const data = await api('/api/transactions', {}, this.token)
    return data.map((r: any) => new Transaction(r.id, r.created_at, r.book_id, r.borrower_id, r.book_title, r.borrower_name, r.borrow_date, r.due_date, r.return_date, r.status))
  }
  async create(p: { book_id: string; borrower_id: string; borrow_date: string; due_date: string }) {
    return api('/api/transactions', { method: 'POST', body: JSON.stringify(p) }, this.token)
  }
  async markReturned(id: string) {
    return api(`/api/transactions/${id}/return`, { method: 'PATCH' }, this.token)
  }
}

type BookOption = { id: string; title: string; status: string }
type BorrowerOption = { id: string; full_name: string }

const transactionSchema = z.object({
  book_id: z.string().min(1, 'Please select a book'),
  borrower_id: z.string().min(1, 'Please select a borrower'),
  borrow_date: z.string().min(1, 'Borrow date is required'),
  due_date: z.string().min(1, 'Due date is required'),
})

type FormState = { book_id: string; borrower_id: string; borrow_date: string; due_date: string }
const today = new Date().toISOString().split('T')[0]
const twoWeeks = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
const emptyForm: FormState = { book_id: '', borrower_id: '', borrow_date: today, due_date: twoWeeks }

export default function TransactionsPage() {
  const { token } = useAuth()
  const repo = new TransactionRepository(token)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [returnId, setReturnId] = useState<string | null>(null)
  const [books, setBooks] = useState<BookOption[]>([])
  const [borrowers, setBorrowers] = useState<BorrowerOption[]>([])

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const data = await repo.getAll()
      setTransactions(data.map(t => { if (t.status === 'active' && t.isOverdue()) t.status = 'overdue'; return t }))
    } catch (e: any) { toast.error(e.message) }
    setLoading(false)
  }

  const fetchDropdowns = async () => {
    const [b, br] = await Promise.all([api('/api/books', {}, token), api('/api/borrowers', {}, token)])
    setBooks(b.filter((book: BookOption) => book.status === 'available'))
    setBorrowers(br)
  }

  useEffect(() => { fetchTransactions() }, [])

  const openAdd = () => { fetchDropdowns(); setForm(emptyForm); setErrors({}); setDialogOpen(true) }

  const handleSave = async () => {
    const result = transactionSchema.safeParse(form)
    if (!result.success) {
      const fe: Record<string, string> = {}
      result.error.issues.forEach(i => { if (i.path[0]) fe[i.path[0] as string] = i.message })
      setErrors(fe); return
    }
    setSaving(true)
    try {
      await repo.create(result.data)
      toast.success('Transaction added'); setDialogOpen(false); fetchTransactions()
    } catch (e: any) { toast.error(e.message) }
    setSaving(false)
  }

  const handleReturn = async () => {
    if (!returnId) return
    try { await repo.markReturned(returnId); toast.success('Book marked as returned'); fetchTransactions() }
    catch (e: any) { toast.error(e.message) }
    setReturnId(null)
  }

  const filtered = transactions.filter(t => filter === 'all' || t.status === filter)

  const statusStyle = (status: string) => {
    if (status === 'returned') return 'bg-gray-100 text-gray-700'
    if (status === 'overdue') return 'bg-red-100 text-red-700'
    return 'bg-green-100 text-green-700'
  }

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2"><ArrowLeftRight className="h-7 w-7 text-primary" />Transactions</h1>
          <p className="text-gray-500 mt-1">Track book borrowing and returns.</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-800 transition-colors">
          <Plus className="h-4 w-4" /> Add Transaction
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {['all', 'active', 'returned', 'overdue'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${filter === f ? 'bg-primary text-white' : 'border border-border hover:bg-gray-50'}`}>
            {f}
          </button>
        ))}
      </div>

      <div className="border border-border rounded-lg bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border">
            <th className="text-left px-4 py-3 font-medium text-gray-500">Borrower</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Book</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Borrow Date</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Due Date</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Return Date</th>
            <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
            <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
          </tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} className="text-center text-gray-400 py-8">Loading...</td></tr>
              : filtered.length === 0 ? <tr><td colSpan={7} className="text-center text-gray-400 py-8">No transactions found.</td></tr>
              : filtered.map(t => (
                <tr key={t.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{t.borrowerName}</td>
                  <td className="px-4 py-3">{t.bookTitle}</td>
                  <td className="px-4 py-3">{t.borrowDate}</td>
                  <td className="px-4 py-3">{t.dueDate}</td>
                  <td className="px-4 py-3 text-gray-400">{t.returnDate || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${statusStyle(t.status)}`}>{t.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {t.status !== 'returned' && (
                      <button onClick={() => setReturnId(t.id)} className="flex items-center gap-1 text-green-600 hover:text-green-800 text-sm">
                        <CheckCheck className="h-4 w-4" /> Return
                      </button>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {dialogOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">Add Transaction</h2>
            <div className="space-y-2">
              <label className="text-sm font-medium">Borrower *</label>
              <select value={form.borrower_id} onChange={e => setForm({ ...form, borrower_id: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option value="">Select borrower...</option>
                {borrowers.map(b => <option key={b.id} value={b.id}>{b.full_name}</option>)}
              </select>
              {errors.borrower_id && <p className="text-xs text-red-600">{errors.borrower_id}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Book *</label>
              <select value={form.book_id} onChange={e => setForm({ ...form, book_id: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option value="">Select available book...</option>
                {books.length === 0 ? <option disabled>No available books</option> : books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
              </select>
              {errors.book_id && <p className="text-xs text-red-600">{errors.book_id}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Borrow Date *</label>
                <input type="date" value={form.borrow_date} onChange={e => setForm({ ...form, borrow_date: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                {errors.borrow_date && <p className="text-xs text-red-600">{errors.borrow_date}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Due Date *</label>
                <input type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                {errors.due_date && <p className="text-xs text-red-600">{errors.due_date}</p>}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setDialogOpen(false)} disabled={saving}
                className="px-4 py-2 border border-border rounded-md text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleSave} disabled={saving}
                className="px-4 py-2 bg-primary text-white rounded-md text-sm hover:bg-green-800 disabled:opacity-50">
                {saving ? 'Saving...' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      {returnId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold">Mark as returned?</h2>
            <p className="text-sm text-gray-500">This will set today as the return date and mark the book as available again.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setReturnId(null)} className="px-4 py-2 border border-border rounded-md text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleReturn} className="px-4 py-2 bg-primary text-white rounded-md text-sm hover:bg-green-800">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
