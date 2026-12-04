import { AxiosError } from 'axios'
import type { AxiosResponse } from 'axios'
import { AddMemberError, failureOf, membershipFailure, rosterFailure } from './errors'

function answer(status: number, message?: string) {
  return new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data: message ? { message } : {},
  } as AxiosResponse)
}

describe('rosterFailure', () => {
  it.each([
    [answer(404, 'User not found: a@b.c'), 'notFound'],
    [answer(409), 'onRoster'],
    [answer(400, 'User is not a student'), 'notStudent'],
    [answer(400, 'Cannot add yourself as a student'), 'self'],
    [answer(500), 'failed'],
    [new Error('offline'), 'failed'],
  ])('reads %s as %s', (error, failure) => {
    expect(rosterFailure(error)).toBe(failure)
  })
})

describe('membershipFailure', () => {
  it('reads a conflict as a student already in the workspace', () => {
    expect(membershipFailure(answer(409))).toBe('duplicate')
    expect(membershipFailure(answer(500))).toBe('failed')
  })
})

describe('failureOf', () => {
  it('falls back to a generic failure for an unexpected error', () => {
    expect(failureOf(new AddMemberError('self'))).toBe('self')
    expect(failureOf(new Error('boom'))).toBe('failed')
  })
})
