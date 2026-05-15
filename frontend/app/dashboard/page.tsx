'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { ordersApi, gigsApi } from '@/lib/api'
import { Package, Star, DollarSign, Plus } from 'lucide-react'

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuthStore()
  const router = useRouter()
  const [orders, setOrders] = useState<any[]>([])
  const [gigs, setGigs] = useState<any[]>([])

  useEffect(() => {
    if (!isAuthenticated()) { router.push('/auth/login'); return }
    ordersApi.list().then((r) => setOrders(r.data))
    if (user?.role === 'freelancer') {
      gigsApi.list({ limit: 10 }).then((r) => setGigs(r.data))
    }
  }, [])

  if (!user) return null

  const activeOrders = orders.filter((o) => o.status === 'active' || o.status === 'pending')
  const completedOrders = orders.filter((o) => o.status === 'completed')

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-gray-500">Welcome back, {user.full_name}!</p>
        </div>
        {user.role === 'freelancer' && (
          <Link href="/gigs/create" className="btn-primary flex items-center gap-2">
            <Plus size={18} /> New Gig
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="card">
          <Package className="text-sky-500 mb-2" size={24} />
          <div className="text-2xl font-bold">{activeOrders.length}</div>
          <div className="text-gray-500 text-sm">Active Orders</div>
        </div>
        <div className="card">
          <Star className="text-yellow-500 mb-2" size={24} />
          <div className="text-2xl font-bold">{user.rating.toFixed(1)}</div>
          <div className="text-gray-500 text-sm">Rating</div>
        </div>
        <div className="card">
          <Package className="text-green-500 mb-2" size={24} />
          <div className="text-2xl font-bold">{completedOrders.length}</div>
          <div className="text-gray-500 text-sm">Completed</div>
        </div>
        <div className="card">
          <DollarSign className="text-purple-500 mb-2" size={24} />
          <div className="text-2xl font-bold">${user.balance.toFixed(0)}</div>
          <div className="text-gray-500 text-sm">Balance</div>
        </div>
      </div>

      {/* Orders */}
      <div className="card mb-6">
        <h2 className="text-xl font-bold mb-4">Recent Orders</h2>
        {orders.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No orders yet</p>
        ) : (
          <div className="space-y-3">
            {orders.slice(0, 10).map((order) => (
              <Link key={order.id} href={`/orders/${order.id}`}
                className="flex items-center justify-between p-3 border rounded-lg hover:border-sky-300 transition-colors">
                <div>
                  <div className="font-medium">{order.order_number}</div>
                  <div className="text-sm text-gray-500">${order.amount}</div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status] || 'bg-gray-100'}`}>
                  {order.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  active: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  in_revision: 'bg-purple-100 text-purple-700',
}
