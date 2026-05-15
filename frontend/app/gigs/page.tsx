'use client'
import { useEffect, useState } from 'react'
import { gigsApi } from '@/lib/api'
import Link from 'next/link'
import { Star, Clock, RefreshCw } from 'lucide-react'

export default function GigsPage() {
  const [gigs, setGigs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    gigsApi.list({ search, limit: 24 }).then((r) => {
      setGigs(r.data)
      setLoading(false)
    })
  }, [search])

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <input
          className="input flex-1"
          placeholder="Search gigs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input w-auto">
          <option>All Categories</option>
          <option>Web Development</option>
          <option>Design</option>
          <option>Writing</option>
        </select>
        <select className="input w-auto">
          <option>Sort: Newest</option>
          <option>Sort: Rating</option>
          <option>Sort: Price</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="bg-gray-200 h-40 rounded-lg mb-4" />
              <div className="bg-gray-200 h-4 rounded mb-2" />
              <div className="bg-gray-200 h-4 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : gigs.length === 0 ? (
        <div className="text-center py-20 text-gray-500">No gigs found</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {gigs.map((gig) => (
            <Link key={gig.id} href={`/gigs/${gig.id}`} className="card hover:shadow-md transition-shadow cursor-pointer group">
              <div className="bg-gradient-to-br from-sky-100 to-sky-200 h-40 rounded-lg mb-4 flex items-center justify-center text-4xl">
                💼
              </div>
              <h3 className="font-medium text-gray-900 group-hover:text-sky-600 line-clamp-2 mb-2">
                {gig.title}
              </h3>
              <div className="flex items-center gap-1 text-yellow-500 text-sm mb-2">
                <Star size={14} fill="currentColor" />
                <span>{gig.rating.toFixed(1)}</span>
                <span className="text-gray-400">({gig.orders_count})</span>
              </div>
              <div className="flex items-center justify-between text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <Clock size={12} /> {gig.delivery_days}d delivery
                </span>
                <span className="flex items-center gap-1">
                  <RefreshCw size={12} /> {gig.revisions} revisions
                </span>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100">
                <span className="text-sky-600 font-bold text-lg">${gig.price}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
