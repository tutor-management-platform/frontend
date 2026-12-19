import { apiErrorMessage, isConflictError } from '@/shared/api'

// The backend answers 409 both for a student already on the roster and for an
// invitation still on its way; only its message tells them apart.
export function isAlreadyInvited(error: unknown): boolean {
  return isConflictError(error) && (apiErrorMessage(error) ?? '').includes('already on its way')
}
