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
  it('renames the photo to the avatar and turns API nulls into optional fields', () => {
    expect(toUser({ ...valid, photoUrl: 'a.png', locale: 'uk' })).toEqual({
      id: 'u1',
      email: 'ann@example.com',
      fullName: 'Ann Tutor',
      role: 'TUTOR',
      phone: undefined,
      avatarUrl: 'a.png',
      bio: undefined,
      timezone: 'Europe/Kyiv',
      locale: 'uk',
      isActive: true,
      hasPassword: true,
      createdAt: '2026-07-01T10:00:00Z',
    })
  })
})
