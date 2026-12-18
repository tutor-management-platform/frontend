import { isAxiosError } from 'axios'
import { toast } from 'sonner'

const FALLBACK_MESSAGE = 'An unexpected error occurred'

// 404 (gone) and 403 (foreign/forbidden id) both mean "no such resource for
// this user" — route loaders convert these to a not-found page. Every other
// failure (500, network, timeout) must stay distinguishable so it isn't
// mislabelled as "not found".
export function isApiError(error: unknown): boolean {
  return isAxiosError(error)
}

export function isNotFoundError(error: unknown): boolean {
  if (!isAxiosError(error)) return false
  const status = error.response?.status
  return status === 404 || status === 403
}

export function isBadRequestError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 400
}

export function isConflictError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409
}

export function isUnauthorizedError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 401
}

// The backend's own message, for the few errors a screen tells apart by it.
export function apiErrorMessage(error: unknown): string | undefined {
  if (!isAxiosError(error)) return undefined
  return (error.response?.data as { message?: string } | undefined)?.message
}

export function handleApiError(error: unknown): void {
  if (!isAxiosError(error)) {
    toast.error(FALLBACK_MESSAGE)
    return
  }

  if (error.code === 'ERR_CANCELED') return

  const data = error.response?.data as { message?: string } | undefined
  const message = data?.message ?? error.message ?? FALLBACK_MESSAGE

  toast.error(message)
}
