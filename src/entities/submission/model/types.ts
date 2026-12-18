import type { AttachmentKind, SubmissionStatus } from '@/shared/api'

export interface SubmissionAttachment {
  id: string
  kind: AttachmentKind
  name?: string
  attachedAt: string
  mimeType?: string
  fileSizeBytes?: number
  url?: string
}

export interface Submission {
  id: string
  homeworkId: string
  answer?: string
  status: SubmissionStatus
  submittedAt?: string
  grade?: number
  feedback?: string
  feedbackAt?: string
  attachments: SubmissionAttachment[]
}

// What the student sees next to a homework: their own progress, read together
// with the due date. Overdue only applies to work not handed in yet.
export type SubmissionState = 'TODO' | 'DRAFT' | 'OVERDUE' | 'SUBMITTED' | 'LATE' | 'REVIEWED'

export type { SubmissionStatus }
