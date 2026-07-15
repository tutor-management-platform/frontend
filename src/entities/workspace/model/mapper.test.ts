import type { WorkspaceResponse, WorkspaceSummary as WorkspaceSummaryDto } from '@/shared/api'
import { toWorkspace, toWorkspaceSummary } from './mapper'

const validSummary: WorkspaceSummaryDto = {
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
  lessonPrice: 25.5,
  currency: 'EUR',
  status: 'ACTIVE',
  createdAt: '2026-07-01T10:00:00Z',
  updatedAt: '2026-07-02T10:00:00Z',
}

describe('toWorkspaceSummary', () => {
  it('maps a valid WorkspaceSummary DTO to the domain summary', () => {
    expect(toWorkspaceSummary(validSummary)).toEqual({
      id: 'w1',
      name: 'Math tutoring',
      description: 'Algebra & geometry',
      status: 'ACTIVE',
    })
  })

  it('keeps description optional', () => {
    expect(toWorkspaceSummary({ ...validSummary, description: undefined }).description).toBeUndefined()
  })

  it('throws when a required field is missing', () => {
    expect(() => toWorkspaceSummary({ id: 'w1' })).toThrow(/missing required fields/)
  })

  it('throws on an unknown status', () => {
    expect(() => toWorkspaceSummary({ ...validSummary, status: 'DRAFT' })).toThrow(/unknown status/)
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
    const mapped = toWorkspace({ ...validResponse, lessonPrice: undefined, currency: undefined })
    expect(mapped.lessonPrice).toBeUndefined()
    expect(mapped.currency).toBeUndefined()
  })

  it('throws when a required field is missing', () => {
    expect(() => toWorkspace({ ...validResponse, tutorId: undefined })).toThrow(
      /missing required fields/,
    )
  })

  it('throws on an unknown status', () => {
    expect(() => toWorkspace({ ...validResponse, status: 'PAUSED' })).toThrow(/unknown status/)
  })
})
