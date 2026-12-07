import type { Submission, SubmissionState } from './types'

const HANDED_IN: Record<Exclude<Submission['status'], 'DRAFT'>, SubmissionState> = {
  SUBMITTED_ON_TIME: 'SUBMITTED',
  SUBMITTED_LATE: 'LATE',
  REVIEWED: 'REVIEWED',
}

export function submissionState(
  submission: Submission | null | undefined,
  dueDate: string | undefined,
  now: Date,
): SubmissionState {
  if (submission && submission.status !== 'DRAFT') return HANDED_IN[submission.status]
  if (dueDate && new Date(dueDate) < now) return 'OVERDUE'
  return submission ? 'DRAFT' : 'TODO'
}

export function isHandedIn(submission: Submission | null | undefined): boolean {
  return Boolean(submission && submission.status !== 'DRAFT')
}
