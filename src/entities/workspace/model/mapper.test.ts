import type { WorkspaceResponse, WorkspaceSummaryResponse } from '@/shared/api'
import { UUID, workspaceMemberResponse } from '@/test/fixtures'
import { toWorkspace, toWorkspaceMember, toWorkspaceSummary } from './mapper'

const validSummary: WorkspaceSummaryResponse = {
  id: 'w1',
  name: 'Math tutoring',
  description: 'Algebra & geometry',
  status: 'ACTIVE',
}

const validResponse: WorkspaceResponse = {
  id: 'w1',
  tutorId: 't1',
  name: 'Math tutoring',
  description: 'Algebra & geometry',
  // The API serialises money as a decimal string, not a number.
  lessonPrice: '25.50',
  currency: 'EUR',
  status: 'ACTIVE',
  createdAt: '2026-07-01T10:00:00Z',
  updatedAt: '2026-07-02T10:00:00Z',
}

describe('toWorkspaceSummary', () => {
  it('maps a valid WorkspaceSummaryResponse to the domain summary', () => {
    expect(toWorkspaceSummary(validSummary)).toEqual({
      id: 'w1',
      name: 'Math tutoring',
      description: 'Algebra & geometry',
      status: 'ACTIVE',
    })
  })

  it('turns a null description into an optional one', () => {
    expect(toWorkspaceSummary({ ...validSummary, description: null }).description).toBeUndefined()
  })
})

describe('toWorkspace', () => {
  it('maps a valid WorkspaceResponse to a domain Workspace', () => {
    expect(toWorkspace(validResponse)).toEqual({
      id: 'w1',
      tutorId: 't1',
      name: 'Math tutoring',
      description: 'Algebra & geometry',
      lessonPrice: 25.5,
      currency: 'EUR',
      status: 'ACTIVE',
      createdAt: '2026-07-01T10:00:00Z',
      updatedAt: '2026-07-02T10:00:00Z',
    })
  })

  it('keeps pricing optional', () => {
    const mapped = toWorkspace({ ...validResponse, lessonPrice: null, currency: null })

    expect(mapped.lessonPrice).toBeUndefined()
    expect(mapped.currency).toBeUndefined()
  })

  it('throws when the price is not a decimal string', () => {
    expect(() => toWorkspace({ ...validResponse, lessonPrice: 'free' })).toThrow(
      /expected a decimal string/,
    )
  })
})

describe('toWorkspaceMember', () => {
  it('keeps the roster entry the membership points at', () => {
    expect(toWorkspaceMember(workspaceMemberResponse())).toEqual({
      tutorStudentId: UUID.rosterEntry,
      studentId: UUID.student,
      fullName: 'Ivan Student',
      email: 'ivan@example.com',
      addedAt: '2026-07-03T10:00:00Z',
    })
  })
})
