import type { StudentResponse } from '@/shared/api'
import { toRosterStudent } from './mapper'

const valid: StudentResponse = {
  id: 'ts1',
  studentId: 's1',
  fullName: 'Ivan Student',
  email: 'ivan@example.com',
  photoUrl: null,
  customLessonPrice: null,
  notes: 'Prefers evening lessons',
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
  photoUrl: null,
  customLessonPrice: null,
      notes: 'Prefers evening lessons',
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
      currency: null,
    })

    expect(mapped.notes).toBeUndefined()
    expect(mapped.currency).toBeUndefined()
  })
})
