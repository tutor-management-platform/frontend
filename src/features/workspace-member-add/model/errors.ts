import { apiErrorMessage, isConflictError, isNotFoundError } from '@/shared/api'

export type AddMemberFailure =
  'notFound' | 'notStudent' | 'self' | 'onRoster' | 'duplicate' | 'failed'

export class AddMemberError extends Error {
  readonly failure: AddMemberFailure

  constructor(failure: AddMemberFailure) {
    super(failure)
    this.failure = failure
  }
}

// POST /api/students answers 400 for both a tutor's email and the tutor's own
// one; only its message tells them apart.
export function rosterFailure(error: unknown): AddMemberFailure {
  if (isNotFoundError(error)) return 'notFound'
  if (isConflictError(error)) return 'onRoster'
  const message = apiErrorMessage(error) ?? ''
  if (message.includes('not a student')) return 'notStudent'
  if (message.includes('yourself')) return 'self'
  return 'failed'
}

export function membershipFailure(error: unknown): AddMemberFailure {
  return isConflictError(error) ? 'duplicate' : 'failed'
}

export function failureOf(error: unknown): AddMemberFailure {
  return error instanceof AddMemberError ? error.failure : 'failed'
}
