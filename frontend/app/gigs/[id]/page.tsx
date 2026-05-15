'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { gigsApi, ordersApi, reviewsApi, usersApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import toast from 'react-hot-toast'
import { Star, Clock, RefreshCw, CheckCircle } from 'lucide-react'

export default function GigDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const { user, isAuthenticated } = useAuthStore()
  const [gig, setGig] = useState<any>(null)
  const [freelancer, setFreelancer] = useState<any>(null)
  const [reviews, setReviews] = useState<any[]>([])
  const [requirements, setRequirements] = useState('')
  const [ordering, setOrdering] = useState(false)

  useEffect(() => {
    if (!id) return
    gigsApi.get(Number(id)).then((r) => {
      setGig(r.data)
      usersApi.getUser(r.data.freelancer_id).then((u) => setFreelancer(u.data))
    })
    reviewsApi.getGigReviews(Number(id)).then((r) => setReviews(r.data))
  }, [id])

  const handleOrder = async () => {
    if (!isAuthenticated()) { router.push('/auth/login'); return }
    if (!requirements.trim()) { toast.error('Please describe your requirements'); return }
    setOrdering(true)
    try {
      const res = await ordersApi.create({ gig_id: gig.id, requirements })
      toast.success('Order placed!')
      router.push(`/orders/${res.data.id}`)
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to place order')
    } finally {
      setOrdering(false)
    }
  }

  if (!gig) return <div className="max-w-6xl mx-auto px-4 py-12 text-center">Loading...</div>

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Gig info */}
        <div className="lg:col-span-2">
          <h1 className="text-3xl font-bold mb-4">{gig.title}</h1>
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-1 text-yellow-500">
              <Star size={16} fill="currentColor" />
              <span className="font-medium">{gig.rating.toFixed(1)}</span>
              <span className="text-gray-400">({gig.orders_count} orders)</span>
            </div>
            <span className="text-gray-400">{gig.views} views</span>
          </div>

          {/* Gallery */}
          <div className="bg-gradient-to-br from-sky-50 to-sky-100 rounded-xl h-64 flex items-center justify-center text-8xl mb-6">
            💼
          </div>

          {/* Description */}
          <div className="card mb-6">
            <h2 className="text-xl font-bold mb-3">About This Gig</h2>
            <p className="text-gray-600 leading-relaxed">{gig.description}</p>
          </div>

          {/* Tags */}
          {gig.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {gig.tags.map((t: string) => (
                <span key={t} className="bg-sky-50 text-sky-700 px-3 py-1 rounded-full text-sm">{t}</span>
              ))}
            </div>
          )}

          {/* Reviews */}
          <div className="card">
            <h2 className="text-xl font-bold mb-4">Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="text-gray-500">No reviews yet</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="border-b pb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="flex text-yellow-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={14} fill={i < r.rating ? 'currentColor' : 'none'} />
                        ))}
                      </div>
                      <span className="text-sm text-gray-500">{new Date(r.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-gray-600 text-sm">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Order panel */}
        <div className="space-y-4">
          <div className="card sticky top-20">
            <div className="text-3xl font-bold text-sky-600 mb-4">${gig.price}</div>
            <div className="space-y-2 mb-4 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Clock size={16} /> {gig.delivery_days} days delivery
              </div>
              <div className="flex items-center gap-2">
                <RefreshCw size={16} /> {gig.revisions} revisions included
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle size={16} className="text-green-500" /> Secure payment
              </div>
            </div>

            {user?.id !== gig.freelancer_id && (
              <>
                <textarea
                  className="input mb-3 h-28 resize-none"
                  placeholder="Describe your requirements..."
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                />
                <button
                  onClick={handleOrder}
                  disabled={ordering}
                  className="btn-primary w-full"
                >
                  {ordering ? 'Placing Order...' : 'Order Now'}
                </button>
              </>
            )}
          </div>

          {/* Freelancer info */}
          {freelancer && (
            <div className="card">
              <h3 className="font-bold mb-3">About the Seller</h3>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-sky-100 rounded-full flex items-center justify-center text-xl">
                  {freelancer.full_name?.[0] || '?'}
                </div>
                <div>
                  <div className="font-medium">{freelancer.full_name}</div>
                  <div className="text-sm text-gray-500">@{freelancer.username}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 text-yellow-500 text-sm mb-2">
                <Star size={14} fill="currentColor" />
                <span>{freelancer.rating.toFixed(1)}</span>
                <span className="text-gray-400">({freelancer.total_reviews} reviews)</span>
              </div>
              <p className="text-sm text-gray-600">{freelancer.bio}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
