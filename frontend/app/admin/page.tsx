'use client'
import { useEffect, useState } from 'react'
import { adminApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Users, Package, DollarSign, BarChart2 } from 'lucide-react'

export default function AdminPage() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [stats, setStats] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    if (user?.role !== 'admin') { router.push('/'); return }
    adminApi.getStats().then((r) => setStats(r.data))
    adminApi.getUsers().then((r) => setUsers(r.data))
    adminApi.getOrders().then((r) => setOrders(r.data))
  }, [user])

  const toggleUser = async (id: number) => {
    await adminApi.toggleUser(id)
    setUsers((prev) => prev.map((u) => u.id === id ? { ...u, is_active: !u.is_active } : u))
    toast.success('User updated')
  }

  if (!stats) return <div className="text-center py-20">Loading...</div>

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Users', value: stats.total_users, icon: Users, color: 'text-blue-500' },
          { label: 'Total Orders', value: stats.total_orders, icon: Package, color: 'text-green-500' },
          { label: 'Active Gigs', value: stats.total_gigs, icon: BarChart2, color: 'text-purple-500' },
          { label: 'Revenue', value: `$${stats.total_revenue.toFixed(0)}`, icon: DollarSign, color: 'text-yellow-500' },
        ].map((s) => (
          <div key={s.label} className="card">
            <s.icon className={`${s.color} mb-2`} size={24} />
            <div className="text-2xl font-bold">{s.value}</div>
            <div className="text-gray-500 text-sm">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {['overview', 'users', 'orders'].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
              tab === t ? 'bg-sky-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="card">
          <h2 className="font-bold text-lg mb-4">Users ({users.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="pb-2">User</th>
                  <th className="pb-2">Role</th>
                  <th className="pb-2">Rating</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2">
                      <div className="font-medium">{u.full_name}</div>
                      <div className="text-gray-400">{u.email}</div>
                    </td>
                    <td className="py-2 capitalize">{u.role}</td>
                    <td className="py-2">{u.rating.toFixed(1)}</td>
                    <td className="py-2">
                      <span className={`px-2 py-1 rounded-full text-xs ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.is_active ? 'Active' : 'Banned'}
                      </span>
                    </td>
                    <td className="py-2">
                      <button onClick={() => toggleUser(u.id)}
                        className={`px-2 py-1 rounded text-xs ${u.is_active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
                        {u.is_active ? 'Ban' : 'Unban'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="card">
          <h2 className="font-bold text-lg mb-4">Orders ({orders.length})</h2>
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-medium">{o.order_number}</div>
                  <div className="text-sm text-gray-500">${o.amount}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2 py-1 bg-gray-100 rounded text-xs">{o.status}</span>
                  {o.status === 'disputed' && (
                    <div className="flex gap-1">
                      <button onClick={() => adminApi.resolveDispute(o.id, 'client').then(() => toast.success('Resolved'))}
                        className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-xs">→ Client</button>
                      <button onClick={() => adminApi.resolveDispute(o.id, 'freelancer').then(() => toast.success('Resolved'))}
                        className="px-2 py-1 bg-green-50 text-green-600 rounded text-xs">→ Freelancer</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
