import { submissionState } from './state'
import type { Submission } from './types'

const NOW = new Date('2026-10-10T12:00:00Z')
const BEFORE = '2026-10-09T00:00:00Z'
const AFTER = '2026-10-11T00:00:00Z'

function submission(status: Submission['status']): Submission {
  return { id: 's1', homeworkId: 'h1', status, attachments: [] }
}

describe('submissionState', () => {
  it('has nothing to show before the student starts', () => {
    expect(submissionState(null, AFTER, NOW)).toBe('TODO')
  })

  it('marks a started draft in progress', () => {
    expect(submissionState(submission('DRAFT'), AFTER, NOW)).toBe('DRAFT')
  })

  it('flags work not handed in once the due date passes', () => {
    expect(submissionState(null, BEFORE, NOW)).toBe('OVERDUE')
    expect(submissionState(submission('DRAFT'), BEFORE, NOW)).toBe('OVERDUE')
  })

  it('never makes homework without a due date overdue', () => {
    expect(submissionState(null, undefined, NOW)).toBe('TODO')
  })

  it('reads handed-in work from the submission, whatever the date', () => {
    expect(submissionState(submission('SUBMITTED_ON_TIME'), BEFORE, NOW)).toBe('SUBMITTED')
    expect(submissionState(submission('SUBMITTED_LATE'), BEFORE, NOW)).toBe('LATE')
    expect(submissionState(submission('REVIEWED'), BEFORE, NOW)).toBe('REVIEWED')
  })
})
