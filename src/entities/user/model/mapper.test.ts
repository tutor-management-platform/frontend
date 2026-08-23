import type { UserResponse } from '@/shared/api'
import { toUser } from './mapper'

const valid: UserResponse = {
  id: 'u1',
  email: 'ann@example.com',
  photoUrl: null,
  bio: null,
  role: "TUTOR",
  fullName: 'Ann Tutor',
  timezone: 'Europe/Kyiv',
  createdAt: '2026-07-01T10:00:00Z',
  phone: null,
  locale: 'en',
  isActive: true,
}

describe('toUser', () => {
  it('maps a valid UserResponse to a domain User', () => {
    expect(toUser(valid)).toEqual({
      id: 'u1',
      email: 'ann@example.com',
  photoUrl: null,
  bio: null,
  role: "TUTOR",
      fullName: 'Ann Tutor',
      timezone: 'Europe/Kyiv',
      createdAt: '2026-07-01T10:00:00Z',
      updatedAt: '2026-07-02T10:00:00Z',
    })
  })
})
