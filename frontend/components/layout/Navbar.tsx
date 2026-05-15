'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { Bell, LogOut, User, LayoutDashboard } from 'lucide-react'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuthStore()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="text-xl font-bold text-sky-600">
            FreelanceHub
          </Link>

          <div className="flex items-center gap-2">
            <Link href="/gigs" className="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm">
              Browse Gigs
            </Link>

            {isAuthenticated() ? (
              <>
                <Link href="/dashboard" className="text-gray-600 hover:text-gray-900 p-2 rounded-lg">
                  <LayoutDashboard size={20} />
                </Link>
                <Link href="/notifications" className="text-gray-600 hover:text-gray-900 p-2 rounded-lg">
                  <Bell size={20} />
                </Link>
                <Link href="/profile" className="text-gray-600 hover:text-gray-900 p-2 rounded-lg">
                  <User size={20} />
                </Link>
                <button onClick={handleLogout} className="text-gray-600 hover:text-red-500 p-2 rounded-lg">
                  <LogOut size={20} />
                </button>
                <span className="text-sm text-gray-500">{user?.username}</span>
              </>
            ) : (
              <>
                <Link href="/auth/login" className="btn-outline text-sm">Login</Link>
                <Link href="/auth/register" className="btn-primary text-sm">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
