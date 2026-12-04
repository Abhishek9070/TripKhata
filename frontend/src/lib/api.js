const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export function mediaUrl(url) {
  return url?.startsWith('/uploads/') ? `${API_BASE}${url}` : url
}

export async function apiRequest(path, options = {}, token) {
  const headers = { ...options.headers }

  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Cannot reach the API. Start the backend and check VITE_API_URL.')
    }
    throw error
  }

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    if ([502, 503, 504].includes(response.status)) {
      throw new Error('API server is unavailable. Start the backend and check its Supabase connection.')
    }
    const error = new Error(result.error || 'Something went wrong. Please try again.')
    error.status = response.status
    throw error
  }

  return result
}
