import type { UserResponse } from '@/shared/api'
import { toUser } from './mapper'

const valid: UserResponse = {
  id: 'u1',
  email: 'ann@example.com',
  fullName: 'Ann Tutor',
  role: 'TUTOR',
  isActive: true,
}

describe('toUser', () => {
  it('maps a valid UserResponse to a domain User', () => {
    expect(toUser(valid)).toEqual({
      id: 'u1',
      email: 'ann@example.com',
      fullName: 'Ann Tutor',
      role: 'TUTOR',
      phone: undefined,
      avatarUrl: undefined,
      bio: undefined,
      isActive: true,
    })
  })

  it('defaults isActive to false when absent', () => {
    expect(toUser({ ...valid, isActive: undefined }).isActive).toBe(false)
  })

  it('throws when a required field is missing', () => {
    expect(() => toUser({ email: 'a@b.co' })).toThrow(/missing required fields/)
  })

  it('throws on an unknown role', () => {
    expect(() => toUser({ ...valid, role: 'ADMIN' })).toThrow(/unknown role/)
  })
})
