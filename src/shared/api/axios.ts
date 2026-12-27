import axios, { type InternalAxiosRequestConfig } from 'axios'
import { emitSessionExpired } from './session-events'
import { handleApiError } from './error-handler'

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
  _skipErrorHandler?: boolean
}

const AUTH_PATHS_NO_REFRESH = [
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/google/signup',
]

let isRefreshing = false
let refreshSubscribers: Array<{
  resolve: (value: unknown) => void
  reject: (reason: unknown) => void
  config: RetryableConfig
}> = []

// Opt a request out of the global error toast: the caller owns its own error
// UI (page-level error / not-found states) and a toast would double-report.
// Spread into hey-api request options — a literal prop would trip
// excess-property checks since the generated `RequestOptions` has no such field.
export const skipErrorToast = { _skipErrorHandler: true } as const

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Renews the access cookie. Full-page navigations to the backend (an OAuth
// consent) bypass the 401 → refresh interceptor, so they call this first.
export function refreshSession() {
  return apiClient.post('/api/v1/auth/refresh', null, {
    _retry: true,
    _skipErrorHandler: true,
  } as RetryableConfig)
}

function isAuthPath(url: string | undefined): boolean {
  return AUTH_PATHS_NO_REFRESH.some((path) => url?.startsWith(path))
}

function retrySubscribers() {
  refreshSubscribers.forEach(({ resolve, config }) => {
    resolve(apiClient(config))
  })
  refreshSubscribers = []
}

function rejectSubscribers(error: unknown) {
  refreshSubscribers.forEach(({ reject }) => reject(error))
  refreshSubscribers = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config as RetryableConfig | undefined

    if (!axios.isAxiosError(error) || !config) {
      handleApiError(error)
      return Promise.reject(error)
    }

    if (error.code === 'ERR_CANCELED') {
      return Promise.reject(error)
    }

    if (error.response?.status !== 401) {
      if (!config._skipErrorHandler) handleApiError(error)
      return Promise.reject(error)
    }

    if (config._retry || isAuthPath(config.url)) {
      if (!config._skipErrorHandler) handleApiError(error)
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshSubscribers.push({ resolve, reject, config })
      })
    }

    isRefreshing = true
    config._retry = true

    try {
      await refreshSession()

      retrySubscribers()
      return apiClient(config)
    } catch (refreshError) {
      rejectSubscribers(refreshError)
      emitSessionExpired()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)
