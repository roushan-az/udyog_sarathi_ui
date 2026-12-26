const BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '')

export const getToken = () => localStorage.getItem('udyog_token')
export const setToken = (token) => localStorage.setItem('udyog_token', token)
export const clearToken = () => localStorage.removeItem('udyog_token')

export async function apiRequest(path, { method = 'GET', body, params } = {}) {
  let url = `${BASE_URL}${path}`
  if (params) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString()
    if (qs) url += `?${qs}`
  }

  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401) {
    clearToken()
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const firstValidationErr = Array.isArray(data?.errors) ? data.errors[0]?.msg : null
    const message = firstValidationErr || data?.detail || `Request failed (${res.status})`
    throw new Error(message)
  }

  return data
}