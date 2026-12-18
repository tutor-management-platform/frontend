import { AxiosError } from 'axios'
import type { AxiosResponse } from 'axios'
import { AddMemberError, failureOf, membershipFailure } from './errors'

function answer(status: number) {
  return new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data: {},
  } as AxiosResponse)
}

describe('membershipFailure', () => {
  it('reads a conflict as a student already in the workspace', () => {
    expect(membershipFailure(answer(409))).toBe('duplicate')
    expect(membershipFailure(answer(500))).toBe('failed')
  })
})

describe('failureOf', () => {
  it('falls back to a generic failure for an unexpected error', () => {
    expect(failureOf(new AddMemberError('duplicate'))).toBe('duplicate')
    expect(failureOf(new Error('boom'))).toBe('failed')
  })
})
