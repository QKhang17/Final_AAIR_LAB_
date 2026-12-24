// Use the same-origin API proxy so the browser can read the CSRF cookie.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

function csrfCookie() {
  const cookie = document.cookie.split(';').map(part => part.trim()).find(part => part.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : null
}

async function ensureCsrf() {
  if (!csrfCookie()) {
    const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: 'include' })
    if (!response.ok || !csrfCookie()) throw new Error('Unable to initialize the security token.')
  }
  return csrfCookie()
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const csrf = ['GET', 'HEAD', 'OPTIONS'].includes(method) ? null : await ensureCsrf()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(csrf ? { 'X-XSRF-TOKEN': csrf } : {}),
      ...options.headers,
    },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(body?.message || 'Unable to connect to the server.')
    error.status = response.status
    error.code = body?.code
    error.details = body?.details
    throw error
  }
  return body
}

export function loginApi(credentials) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) })
}
export function getCurrentUserApi() { return request('/auth/me') }
export function logoutApi() { return request('/auth/logout', { method: 'POST' }) }
export function api(path, options) { return request(path, options) }

export async function pdfBlob(path) {
  const response = await fetch(`${API_BASE_URL}${path}`, { credentials: 'include' })
  if (!response.ok) throw new Error('Unable to load PDF document.')
  return response.blob()
}
