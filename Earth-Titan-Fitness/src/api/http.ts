// Shared HTTP helper & single source of truth for the JWT Bearer token.
// Every resource file in src/api/ goes through here so Authorization headers
// and 401/403 error handling live in one place.

export const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const TOKEN_KEY = 'etf-token'

let memoryToken: string | null = loadStoredToken()
let unauthorizedHandler: (() => void) | null = null

function loadStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function getAuthToken(): string | null {
  return memoryToken
}

export function isAuthTokenPersisted(): boolean {
  try {
    return Boolean(localStorage.getItem(TOKEN_KEY))
  } catch {
    return true
  }
}

export function setAuthToken(token: string | null, persist = true): void {
  memoryToken = token
  try {
    localStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
    if (token) {
      if (persist) {
        localStorage.setItem(TOKEN_KEY, token)
      } else {
        sessionStorage.setItem(TOKEN_KEY, token)
      }
    }
  } catch {
    // Ignore storage quota / privacy mode errors; memoryToken still works in-tab
  }
}

export function onUnauthorizedResponse(handler: () => void): void {
  unauthorizedHandler = handler
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type Query = Record<string, string | number | boolean | undefined>

function buildUrl(path: string, query?: Query): string {
  const url = new URL(path, BASE_URL)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

function extractServerMessage(text: string, status: number): string {
  if (text) {
    try {
      const parsed = JSON.parse(text) as {
        message?: string | string[]
        error?: string
      }
      if (Array.isArray(parsed.message) && parsed.message.length > 0) {
        return parsed.message.join(' ')
      }
      if (typeof parsed.message === 'string' && parsed.message.trim()) {
        return parsed.message
      }
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error
      }
    } catch {
      // Fall back to status message below
    }
  }

  if (status === 401) return 'Your session has expired or requires sign-in.'
  if (status === 403) return 'You do not have permission to perform this action.'
  if (status === 404) return 'The requested record was not found.'
  return `Request failed (${status}).`
}

export async function http<T>(
  path: string,
  options: RequestInit & { query?: Query } = {},
): Promise<T> {
  const { query, headers, ...init } = options
  const token = getAuthToken()
  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers as Record<string, string> | undefined),
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      ...init,
      headers: requestHeaders,
    })
  } catch {
    throw new ApiError('Cannot reach the server.', 0)
  }

  const text = await response.text()

  if (!response.ok) {
    const isAuthAttempt = path.startsWith('/auth/login') || path.startsWith('/auth/register')
    if (response.status === 401 && token && !isAuthAttempt) {
      unauthorizedHandler?.()
    }
    throw new ApiError(extractServerMessage(text, response.status), response.status)
  }

  return (text ? JSON.parse(text) : undefined) as T
}

export const api = {
  get: <T>(path: string, query?: Query) => http<T>(path, { method: 'GET', query }),
  post: <T>(path: string, body: unknown) =>
    http<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    http<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    http<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T = void>(path: string) => http<T>(path, { method: 'DELETE' }),
}

/** Turns any thrown value into a message a page can show. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}
