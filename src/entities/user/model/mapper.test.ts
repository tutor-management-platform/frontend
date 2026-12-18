import type { UserResponse } from '@/shared/api'
import { toUser } from './mapper'

const valid: UserResponse = {
  id: 'u1',
  email: 'ann@example.com',
  fullName: 'Ann Tutor',
  phone: null,
  photoUrl: null,
  bio: null,
  role: 'TUTOR',
  timezone: 'Europe/Kyiv',
  createdAt: '2026-07-01T10:00:00Z',
  locale: 'en',
  isActive: true,
  hasPassword: true,
}

describe('toUser', () => {
  it('maps a valid UserResponse to a domain User', () => {
    expect(toUser({ ...valid, phone: '+380671112233', photoUrl: 'a.png', bio: 'Hi', locale: 'uk' })).toEqual({
      id: 'u1',
      email: 'ann@example.com',
      fullName: 'Ann Tutor',
      role: 'TUTOR',
      phone: '+380671112233',
      avatarUrl: 'a.png',
      bio: 'Hi',
      timezone: 'Europe/Kyiv',
      locale: 'uk',
      isActive: true,
      hasPassword: true,
      createdAt: '2026-07-01T10:00:00Z',
    })
  })

  it('turns the API nulls into optional domain fields', () => {
    const mapped = toUser(valid)

    expect(mapped.phone).toBeUndefined()
    expect(mapped.avatarUrl).toBeUndefined()
    expect(mapped.bio).toBeUndefined()
  })
})
