import { isAxiosError } from 'axios'
import { toast } from 'sonner'
import type { ErrorResponse, FieldError, ScheduleConflictItem } from './generated'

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

// A 400 with its own reason, such as a wrong password. A failed validation is a
// 400 too, but it names the fields, see `validationErrors`.
export function isBadRequestError(error: unknown): boolean {
  return (
    isAxiosError(error) && error.response?.status === 400 && validationErrors(error).length === 0
  )
}

export function isConflictError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409
}

export function isUnauthorizedError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 401
}

function errorResponse(error: unknown): Partial<ErrorResponse> | undefined {
  return isAxiosError<Partial<ErrorResponse>>(error) ? error.response?.data : undefined
}

// One entry per problem of a request that failed validation; empty for any other error.
export function validationErrors(error: unknown): FieldError[] {
  return errorResponse(error)?.errors ?? []
}

// The dates of a series that other lessons already take; empty for any other error.
export function scheduleConflicts(error: unknown): ScheduleConflictItem[] {
  return errorResponse(error)?.conflicts ?? []
}

// The backend's own message. A failed validation has a general one, so its
// problems are listed instead.
export function apiErrorMessage(error: unknown): string | undefined {
  const problems = validationErrors(error)
  if (problems.length === 0) return errorResponse(error)?.message
  return problems.map(({ field, message }) => (field ? `${field}: ${message}` : message)).join(', ')
}

export function handleApiError(error: unknown): void {
  if (!isAxiosError(error)) {
    toast.error(FALLBACK_MESSAGE)
    return
  }

  if (error.code === 'ERR_CANCELED') return

  toast.error(apiErrorMessage(error) ?? error.message ?? FALLBACK_MESSAGE)
}
