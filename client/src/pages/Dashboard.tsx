import { useEffect, useState } from 'react'
import { Library, BookCheck, BookX, Clock } from 'lucide-react'
import { useAuth, api } from '../lib/auth'

interface Stats {
  total: number
  available: number
  borrowed: number
  overdue: number
  recent: any[]
}

function statusVariant(status: string, due: string, returned: string | null) {
  if (returned) return 'bg-gray-100 text-gray-700'
  const overdue = !returned && new Date(due) < new Date()
  if (overdue || status === 'overdue') return 'bg-red-100 text-red-700'
  return 'bg-green-100 text-green-700'
}

export default function Dashboard() {
  const { token } = useAuth()
  const [stats, setStats] = useState<Stats>({ total: 0, available: 0, borrowed: 0, overdue: 0, recent: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api('/api/stats', {}, token).then(data => {
      setStats(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [token])

  const cards = [
    { label: 'Total Books', value: stats.total, icon: Library, color: 'text-primary' },
    { label: 'Available', value: stats.available, icon: BookCheck, color: 'text-emerald-600' },
    { label: 'Borrowed', value: stats.borrowed, icon: BookX, color: 'text-amber-600' },
    { label: 'Overdue', value: stats.overdue, icon: Clock, color: 'text-red-600' },
  ]

  return (
    <div className="p-8 space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of your library activity</p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(c => {
          const Icon = c.icon
          return (
            <div key={c.label} className="bg-white border border-border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-500">{c.label}</span>
                <Icon className={`h-5 w-5 ${c.color}`} />
              </div>
              <p className="text-3xl font-bold">{loading ? '—' : c.value}</p>
            </div>
          )
        })}
      </section>

      <section>
        <div className="bg-white border border-border rounded-lg">
          <div className="p-4 border-b border-border">
            <h2 className="font-semibold">Recent Transactions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Borrower</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Book</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Borrowed</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Due</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Returned</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="text-center text-gray-400 py-8">Loading...</td></tr>
                ) : stats.recent.length === 0 ? (
                  <tr><td colSpan={6} className="text-center text-gray-400 py-8">No transactions yet.</td></tr>
                ) : stats.recent.map(t => {
                  const overdue = !t.return_date && new Date(t.due_date) < new Date()
                  const label = t.return_date ? 'Returned' : overdue ? 'Overdue' : 'Active'
                  return (
                    <tr key={t.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3">{t.borrower_name || '—'}</td>
                      <td className="px-4 py-3">{t.book_title || '—'}</td>
                      <td className="px-4 py-3">{t.borrow_date}</td>
                      <td className="px-4 py-3">{t.due_date}</td>
                      <td className="px-4 py-3">{t.return_date || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusVariant(t.status, t.due_date, t.return_date)}`}>
                          {label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
