import type { StudentResponse } from '@/shared/api'
import { toRosterStudent } from './mapper'

const valid: StudentResponse = {
  id: 'ts1',
  studentId: 's1',
  fullName: 'Ivan Student',
  email: 'ivan@example.com',
  photoUrl: 'https://cdn.example.com/a.png',
  notes: 'Prefers evening lessons',
  // The API serialises money as a decimal string, not a number.
  customLessonPrice: '30.00',
  currency: 'EUR',
  status: 'ACTIVE',
  createdAt: '2026-07-01T10:00:00Z',
  updatedAt: '2026-07-02T10:00:00Z',
}

describe('toRosterStudent', () => {
  it('maps a valid StudentResponse to a domain RosterStudent', () => {
    expect(toRosterStudent(valid)).toEqual({
      id: 'ts1',
      studentId: 's1',
      fullName: 'Ivan Student',
      email: 'ivan@example.com',
      avatarUrl: 'https://cdn.example.com/a.png',
      notes: 'Prefers evening lessons',
      customPrice: 30,
      currency: 'EUR',
      status: 'ACTIVE',
      createdAt: '2026-07-01T10:00:00Z',
      updatedAt: '2026-07-02T10:00:00Z',
    })
  })

  it('keeps custom price and notes optional (workspace default applies)', () => {
    const mapped = toRosterStudent({
      ...valid,
      notes: null,
      customLessonPrice: null,
      currency: null,
      photoUrl: null,
    })

    expect(mapped.notes).toBeUndefined()
    expect(mapped.customPrice).toBeUndefined()
    expect(mapped.currency).toBeUndefined()
    expect(mapped.avatarUrl).toBeUndefined()
  })

  it('throws when the custom price is not a decimal string', () => {
    expect(() => toRosterStudent({ ...valid, customLessonPrice: 'free' })).toThrow(
      /expected a decimal string/,
    )
  })
})
