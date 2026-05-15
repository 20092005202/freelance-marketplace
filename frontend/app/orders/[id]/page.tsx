'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { ordersApi, chatApi, filesApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { WS_URL } from '@/lib/api'
import { Send, Upload, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  active: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  in_revision: 'bg-purple-100 text-purple-700',
}

export default function OrderPage() {
  const { id } = useParams()
  const { user } = useAuthStore()
  const [order, setOrder] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState('')
  const [files, setFiles] = useState<any[]>([])
  const wsRef = useRef<WebSocket | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!id || !user) return
    ordersApi.get(Number(id)).then((r) => setOrder(r.data))
    chatApi.getMessages(Number(id)).then((r) => setMessages(r.data))
    filesApi.listOrderFiles(Number(id)).then((r) => setFiles(r.data))

    // WebSocket
    const ws = new WebSocket(`${WS_URL}/api/chat/ws/${id}/${user.id}`)
    wsRef.current = ws
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data)
      setMessages((prev) => [...prev, msg])
    }
    return () => ws.close()
  }, [id, user])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = () => {
    if (!input.trim() || !wsRef.current) return
    wsRef.current.send(JSON.stringify({ content: input }))
    setInput('')
  }

  const handleFileUpload = async (e: any) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const res = await filesApi.upload(Number(id), file)
      setFiles((prev) => [...prev, res.data])
      toast.success('File uploaded!')
    } catch {
      toast.error('Upload failed')
    }
  }

  const handleStatusUpdate = async (status: string) => {
    try {
      await ordersApi.updateStatus(Number(id), status)
      setOrder((prev: any) => ({ ...prev, status }))
      toast.success(`Order ${status}`)
    } catch {
      toast.error('Failed to update status')
    }
  }

  if (!order) return <div className="text-center py-20">Loading...</div>

  const isClient = user?.id === order.client_id
  const isFreelancer = user?.id === order.freelancer_id

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order info */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="font-bold text-lg mb-3">{order.order_number}</h2>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>
              {order.status}
            </span>
            <div className="mt-4 space-y-2 text-sm text-gray-600">
              <div><strong>Amount:</strong> ${order.amount}</div>
              <div><strong>Deadline:</strong> {order.delivery_deadline ? new Date(order.delivery_deadline).toLocaleDateString() : 'N/A'}</div>
              <div><strong>Requirements:</strong> {order.requirements}</div>
            </div>

            {/* Actions */}
            <div className="mt-4 space-y-2">
              {isFreelancer && order.status === 'active' && (
                <button onClick={() => handleStatusUpdate('in_revision')} className="btn-outline w-full text-sm">
                  Request Revision
                </button>
              )}
              {isClient && order.status === 'active' && (
                <button onClick={() => handleStatusUpdate('completed')} className="btn-primary w-full text-sm flex items-center justify-center gap-2">
                  <CheckCircle size={16} /> Mark Complete & Release Payment
                </button>
              )}
            </div>
          </div>

          {/* Files */}
          <div className="card">
            <h3 className="font-bold mb-3">Files</h3>
            {files.map((f) => (
              <a key={f.id} href={f.url} target="_blank" rel="noreferrer"
                className="block text-sky-600 hover:underline text-sm py-1 truncate">
                📎 {f.original_name}
              </a>
            ))}
            <label className="mt-3 flex items-center gap-2 cursor-pointer text-sm text-gray-500 hover:text-sky-600">
              <Upload size={16} />
              <span>Upload file</span>
              <input type="file" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        </div>

        {/* Chat */}
        <div className="lg:col-span-2 card flex flex-col h-[600px]">
          <h2 className="font-bold text-lg mb-4">Messages</h2>
          <div className="flex-1 overflow-y-auto space-y-3 mb-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] px-4 py-2 rounded-2xl text-sm ${
                  msg.sender_id === user?.id
                    ? 'bg-sky-500 text-white rounded-br-sm'
                    : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                }`}>
                  {msg.content}
                  <div className={`text-xs mt-1 ${msg.sender_id === user?.id ? 'text-sky-200' : 'text-gray-400'}`}>
                    {new Date(msg.created_at).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Type a message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            />
            <button onClick={sendMessage} className="btn-primary px-4">
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
