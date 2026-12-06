import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi, type AuthResponse, type RegisterPayload, type SessionUser } from '@/api/auth'
import {
  ApiError,
  errorMessage,
  getAuthToken,
  isAuthTokenPersisted,
  onUnauthorizedResponse,
  setAuthToken,
} from '@/api/http'
import type { UserRole } from '@/types/api'

const USER_STORAGE_KEY = 'etf-session'

function loadCachedUser(): SessionUser | null {
  try {
    const raw =
      localStorage.getItem(USER_STORAGE_KEY) ?? sessionStorage.getItem(USER_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SessionUser) : null
  } catch {
    return null
  }
}

function saveCachedUser(user: SessionUser | null, persist = true): void {
  try {
    localStorage.removeItem(USER_STORAGE_KEY)
    sessionStorage.removeItem(USER_STORAGE_KEY)
    if (user) {
      const serialized = JSON.stringify(user)
      if (persist) {
        localStorage.setItem(USER_STORAGE_KEY, serialized)
      } else {
        sessionStorage.setItem(USER_STORAGE_KEY, serialized)
      }
    }
  } catch {
    // Ignore storage errors
  }
}

/** Where each role lands after logging in. */
export const homeForRole: Record<UserRole, string> = {
  customer: '/membership',
  employee: '/employee-status',
  admin: '/admin',
}

export const useAuthStore = defineStore('auth', () => {
  const initialToken = getAuthToken()
  if (!initialToken) {
    // Clean up any pre-JWT mock session from earlier milestones
    saveCachedUser(null)
  }

  const token = ref<string | null>(initialToken)
  const user = ref<SessionUser | null>(initialToken ? loadCachedUser() : null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const isLoggedIn = computed(() => Boolean(token.value && user.value))
  const role = computed<UserRole | null>(() =>
    token.value ? (user.value?.role ?? null) : null,
  )

  function applyAuthSession(res: AuthResponse, persist = true) {
    token.value = res.token
    user.value = res.user
    setAuthToken(res.token, persist)
    saveCachedUser(res.user, persist)
  }

  async function login(
    email: string,
    password: string,
    expectedRole: UserRole,
    gymId?: string,
    remember = true,
  ): Promise<SessionUser> {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.login({
        email: email.trim().toLowerCase(),
        password,
        role: expectedRole,
        ...(expectedRole === 'customer' && gymId?.trim()
          ? { gymId: gymId.trim().toUpperCase() }
          : {}),
      })
      applyAuthSession(res, remember)
      return res.user
    } catch (e) {
      error.value = errorMessage(e)
      throw e
    } finally {
      loading.value = false
    }
  }

  async function register(
    payload: RegisterPayload,
    remember = true,
  ): Promise<AuthResponse> {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.register({
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        ...(payload.branchId ? { branchId: payload.branchId } : {}),
        ...(payload.plan ? { plan: payload.plan } : {}),
      })
      applyAuthSession(res, remember)
      return res
    } catch (e) {
      error.value = errorMessage(e)
      throw e
    } finally {
      loading.value = false
    }
  }

  function logout() {
    token.value = null
    user.value = null
    error.value = null
    setAuthToken(null)
    saveCachedUser(null)
  }

  async function refreshSession() {
    if (!token.value) return
    try {
      const freshUser = await authApi.me()
      user.value = freshUser
      saveCachedUser(freshUser, isAuthTokenPersisted())
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        logout()
      }
    }
  }

  onUnauthorizedResponse(() => {
    logout()
  })

  if (token.value) {
    void refreshSession()
  }

  return {
    token,
    user,
    loading,
    error,
    isLoggedIn,
    role,
    login,
    register,
    logout,
    refreshSession,
  }
})
