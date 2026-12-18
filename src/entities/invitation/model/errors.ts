import { apiErrorMessage, isConflictError } from '@/shared/api'

// The backend answers 409 both for a student already on the roster and for a
// second send within a minute; only its message tells them apart.
export function isResendCooldown(error: unknown): boolean {
  return isConflictError(error) && (apiErrorMessage(error) ?? '').includes('less than a minute')
}
