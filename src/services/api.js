const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api'

const getActiveMode = () => {
  if (typeof window === 'undefined') return 'buyer'
  const v = localStorage.getItem('ddai_active_mode')
  return v === 'seller' ? 'seller' : 'buyer'
}

const authHeaders = (token) => ({
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
  'X-Active-Role': getActiveMode().toUpperCase(),
})

const handleResponse = async (res) => {
  if (!res.ok) {
    const text = await res.text()
    const error = text || res.statusText
    throw new Error(error)
  }
  return res.json()
}

const buildQuery = (params = {}) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')

export const getProducts = async (params = {}) => {
  const qs = buildQuery(params)
  const res = await fetch(`${BASE_URL}/products${qs ? `?${qs}` : ''}`)
  return handleResponse(res)
}

export const getProductById = async (id) => {
  const res = await fetch(`${BASE_URL}/products/${id}`)
  return handleResponse(res)
}

export const getProductComments = async (productId, params = {}) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ddai_token') : null
  const qs = buildQuery(params)
  const res = await fetch(`${BASE_URL}/products/${productId}/comments${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

export const addProductComment = async (productId, content) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ddai_token') : null
  const res = await fetch(`${BASE_URL}/products/${productId}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ content }),
  })
  return handleResponse(res)
}

export const getSuppliers = async () => {
  const res = await fetch(`${BASE_URL}/suppliers`)
  return handleResponse(res)
}

export const getSupplierById = async (id) => {
  const res = await fetch(`${BASE_URL}/suppliers/${id}`)
  return handleResponse(res)
}

export const getOrders = async (params = {}, options = {}) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ddai_token') : null
  const qs = buildQuery(params)
  const res = await fetch(`${BASE_URL}/orders${qs ? `?${qs}` : ''}`, {
    signal: options.signal,
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

export const getOrderById = async (id) => {
  const res = await fetch(`${BASE_URL}/orders/${id}`)
  return handleResponse(res)
}

export const getLeads = async () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ddai_token') : null
  const res = await fetch(`${BASE_URL}/leads`, {
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

export const createProductApi = async ({ name, description, price, moq, category, images = [], token }) => {
  const res = await fetch(`${BASE_URL}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ name, description, price, moq, category, images }),
  })
  return handleResponse(res)
}

export const updateProductApi = async ({ id, data, token }) => {
  const res = await fetch(`${BASE_URL}/products/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export const createOrder = async ({ productId, quantity, token }) => {
  const res = await fetch(`${BASE_URL}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ productId, quantity }),
  })
  return handleResponse(res)
}

// Auth
export const registerUser = async ({ name, email, password, asSeller = false }) => {
  const res = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, asSeller }),
  })
  return handleResponse(res)
}

export const loginUser = async ({ email, password }) => {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return handleResponse(res)
}

export const fetchMe = async (token) => {
  const res = await fetch(`${BASE_URL}/auth/me`, {
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

export const apiSwitchRole = async (role, token) => {
  const res = await fetch(`${BASE_URL}/auth/switch-role`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ role }),
  })
  return handleResponse(res)
}

export const apiAddRole = async (role, token) => {
  const res = await fetch(`${BASE_URL}/auth/add-role`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ role }),
  })
  return handleResponse(res)
}

export const getSellerAnalytics = async ({ range = '30d', token }) => {
  const res = await fetch(`${BASE_URL}/seller/analytics?range=${encodeURIComponent(range)}`, {
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

// Messaging
export const getConversations = async (token) => {
  const res = await fetch(`${BASE_URL}/messages`, {
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

export const getLeadMessages = async (leadId, token) => {
  const res = await fetch(`${BASE_URL}/leads/${leadId}/messages`, {
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

export const sendLeadMessage = async (leadId, payload, token) => {
  const res = await fetch(`${BASE_URL}/leads/${leadId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const markLeadMessagesRead = async (leadId, token) => {
  const res = await fetch(`${BASE_URL}/leads/${leadId}/messages/read`, {
    method: 'PATCH',
    headers: authHeaders(token),
  })
  return handleResponse(res)
}

