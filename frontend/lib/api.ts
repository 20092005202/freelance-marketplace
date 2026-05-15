import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const api = axios.create({
  baseURL: `${API_URL}/api`,
})

// Attach token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token')
      window.location.href = '/auth/login'
    }
    return Promise.reject(err)
  }
)

// Auth
export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
}

// Users
export const usersApi = {
  getMe: () => api.get('/users/me'),
  updateMe: (data: any) => api.put('/users/me', data),
  getUser: (id: number) => api.get(`/users/${id}`),
}

// Gigs
export const gigsApi = {
  list: (params?: any) => api.get('/gigs', { params }),
  get: (id: number) => api.get(`/gigs/${id}`),
  create: (data: any) => api.post('/gigs', data),
  update: (id: number, data: any) => api.put(`/gigs/${id}`, data),
  delete: (id: number) => api.delete(`/gigs/${id}`),
  uploadImage: (id: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/gigs/${id}/images`, form)
  },
}

// Orders
export const ordersApi = {
  list: () => api.get('/orders'),
  get: (id: number) => api.get(`/orders/${id}`),
  create: (data: any) => api.post('/orders', data),
  updateStatus: (id: number, status: string) =>
    api.put(`/orders/${id}/status`, null, { params: { status } }),
}

// Chat
export const chatApi = {
  getMessages: (orderId: number) => api.get(`/chat/orders/${orderId}/messages`),
}

// Payments
export const paymentsApi = {
  createIntent: (orderId: number) => api.post('/payments/create-intent', { order_id: orderId }),
  release: (orderId: number) => api.post(`/payments/release/${orderId}`),
}

// Reviews
export const reviewsApi = {
  create: (data: any) => api.post('/reviews', data),
  getGigReviews: (gigId: number) => api.get(`/reviews/gig/${gigId}`),
  getUserReviews: (userId: number) => api.get(`/reviews/user/${userId}`),
}

// Files
export const filesApi = {
  upload: (orderId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/files/upload/${orderId}`, form)
  },
  listOrderFiles: (orderId: number) => api.get(`/files/order/${orderId}`),
}

// Notifications
export const notificationsApi = {
  list: () => api.get('/notifications'),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
}

// Admin
export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  toggleUser: (id: number) => api.put(`/admin/users/${id}/toggle`),
  getOrders: (status?: string) => api.get('/admin/orders', { params: { status } }),
  resolveDispute: (orderId: number, resolution: string) =>
    api.put(`/admin/orders/${orderId}/dispute`, null, { params: { resolution } }),
  removeGig: (id: number) => api.delete(`/admin/gigs/${id}`),
}

export const WS_URL = API_URL.replace('http', 'ws')
