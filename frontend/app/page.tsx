import Link from 'next/link'
import { Search, Star, Shield, Zap } from 'lucide-react'

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-sky-600 to-sky-800 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-4">Find Expert Freelancers</h1>
          <p className="text-sky-100 text-xl mb-8">Connect with top professionals for any project</p>
          <div className="flex max-w-lg mx-auto gap-2">
            <input
              className="flex-1 px-4 py-3 rounded-lg text-gray-900 focus:outline-none"
              placeholder="Search for services..."
            />
            <Link href="/gigs" className="bg-orange-500 hover:bg-orange-600 px-6 py-3 rounded-lg font-medium flex items-center gap-2">
              <Search size={18} /> Search
            </Link>
          </div>
          <p className="mt-4 text-sky-200 text-sm">Popular: Web Design, React, Python, Logo Design</p>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-10">Browse by Category</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link key={cat.name} href={`/gigs?category=${cat.slug}`}
              className="card hover:border-sky-300 hover:shadow-md transition-all text-center cursor-pointer">
              <div className="text-4xl mb-3">{cat.icon}</div>
              <div className="font-medium">{cat.name}</div>
              <div className="text-gray-500 text-sm">{cat.count}+ services</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-100 py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-10">Why FreelanceHub?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((f) => (
              <div key={f.title} className="card text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-sky-100 rounded-full mb-4">
                  <f.icon className="text-sky-600" size={24} />
                </div>
                <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-gray-600 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 text-center">
        <h2 className="text-3xl font-bold mb-4">Ready to start?</h2>
        <p className="text-gray-600 mb-8">Join thousands of freelancers and clients today</p>
        <div className="flex justify-center gap-4">
          <Link href="/auth/register?role=freelancer" className="btn-primary">Become a Freelancer</Link>
          <Link href="/gigs" className="btn-outline">Find Talent</Link>
        </div>
      </section>
    </div>
  )
}

const categories = [
  { name: 'Web Development', slug: 'web-dev', icon: '💻', count: 1200 },
  { name: 'Graphic Design', slug: 'design', icon: '🎨', count: 850 },
  { name: 'Writing', slug: 'writing', icon: '✍️', count: 630 },
  { name: 'Marketing', slug: 'marketing', icon: '📈', count: 440 },
  { name: 'Video & Animation', slug: 'video', icon: '🎬', count: 320 },
  { name: 'Data Science', slug: 'data', icon: '📊', count: 290 },
  { name: 'Mobile Apps', slug: 'mobile', icon: '📱', count: 510 },
  { name: 'DevOps', slug: 'devops', icon: '☁️', count: 180 },
]

const features = [
  { title: 'Verified Professionals', icon: Star, desc: 'All freelancers are reviewed and rated by real clients' },
  { title: 'Secure Payments', icon: Shield, desc: 'Escrow system protects your money until work is delivered' },
  { title: 'Fast Delivery', icon: Zap, desc: 'Get your project done in days, not weeks' },
]
