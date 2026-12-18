/**
 * Client for the Python FastAPI backend (backend/app).
 *
 * Every function maps to a real route under /api; see the interactive docs at
 * http://127.0.0.1:8000/docs. The base URL comes from VITE_API_BASE_URL and
 * defaults to the local uvicorn port.
 */

// Base URL, in order of preference:
// 1. VITE_API_BASE_URL, inlined at build time (Android, or an API on another host).
// 2. Same-origin /api in a production build, so the deployment's /api route reaches
//    the API service and the browser never needs a cross-origin request.
// 3. The local uvicorn port while running `vite dev`.
const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8000/api' : '/api')
).replace(/\/$/, '')

// Shown while running `npm run dev` when the browser cannot reach the API at all.
// A stopped uvicorn server is by far the most common cause.
export const API_OFFLINE_HINT = import.meta.env.DEV
  ? 'The FastAPI server on port 8000 is not running. Start it with ./dev.sh from the repository root.'
  : null

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const isFormData = body instanceof FormData

  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      headers: body && !isFormData ? { 'Content-Type': 'application/json' } : undefined,
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(
      API_OFFLINE_HINT ?? 'Cannot reach the CropSense API. Check your connection and try again.',
      0,
      null,
    )
  }

  const isJson = res.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? await res.json() : null

  if (!res.ok) {
    const detail = payload?.detail
    throw new ApiError(
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail) && detail[0]?.msg
          ? `${detail[0].loc?.slice(1).join('.') || 'input'}: ${detail[0].msg}`
          : detail?.code
            ? detail.code
            : `Request failed with status ${res.status}`,
      res.status,
      payload,
    )
  }
  return payload
}

export const api = {
  /** GET /health -> { status, database, version, crops_available } */
  health: () => request('/health'),

  /** GET /crops -> crop knowledge base with requirement ranges. */
  listCrops: () => request('/crops'),

  /** POST /recommendations — soil + climate values -> five ranked crops. */
  createRecommendation: (input) =>
    request('/recommendations', { method: 'POST', body: input }),

  /** POST /soil-reports/extract — read soil values from a PDF report's text layer. */
  extractSoilReport: (file) => {
    const body = new FormData()
    body.append('file', file)
    return request('/soil-reports/extract', { method: 'POST', body })
  },

  /** GET /recommendations — saved summaries, newest first. */
  listRecommendations: (limit = 50, signal) =>
    request(`/recommendations?limit=${limit}`, { signal }),

  getRecommendation: (id, signal) => request(`/recommendations/${id}`, { signal }),

  createFarmer: (farmer) => request('/farmers', { method: 'POST', body: farmer }),

  getFarmer: (id) => request(`/farmers/${id}`),

  listFarmers: (limit = 50) => request(`/farmers?limit=${limit}`),
}

export { BASE_URL }
