import type { StudentDirectoryResponse } from '@/shared/api'
import { toRosterStudent } from './mapper'

const valid: StudentDirectoryResponse = {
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
}

describe('toRosterStudent', () => {
  it('maps a valid StudentDirectoryResponse to a domain RosterStudent', () => {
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
      notes: undefined,
      customPrice: undefined,
      currency: undefined,
      avatarUrl: undefined,
    })
    expect(mapped.notes).toBeUndefined()
    expect(mapped.customPrice).toBeUndefined()
    expect(mapped.currency).toBeUndefined()
    expect(mapped.avatarUrl).toBeUndefined()
  })

  it('throws when a required field is missing', () => {
    expect(() => toRosterStudent({ ...valid, email: undefined })).toThrow(
      /missing required fields/,
    )
  })

  it('throws on an unknown status', () => {
    expect(() => toRosterStudent({ ...valid, status: 'PENDING' })).toThrow(/unknown status/)
  })
})
