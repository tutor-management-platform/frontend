import { isConflictError } from '@/shared/api'

export type AddMemberFailure = 'duplicate' | 'failed'

export class AddMemberError extends Error {
  readonly failure: AddMemberFailure

  constructor(failure: AddMemberFailure) {
    super(failure)
    this.failure = failure
  }
}

export function membershipFailure(error: unknown): AddMemberFailure {
  return isConflictError(error) ? 'duplicate' : 'failed'
}

export function failureOf(error: unknown): AddMemberFailure {
  return error instanceof AddMemberError ? error.failure : 'failed'
}
