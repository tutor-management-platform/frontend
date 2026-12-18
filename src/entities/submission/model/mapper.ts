import type { HomeworkSubmissionResponse, SubmissionAttachmentResponse } from '@/shared/api'
import type { Submission, SubmissionAttachment } from './types'

export function toSubmissionAttachment(dto: SubmissionAttachmentResponse): SubmissionAttachment {
  return {
    id: dto.id,
    kind: dto.kind,
    name: dto.name ?? undefined,
    attachedAt: dto.attachedAt,
    mimeType: dto.mimeType ?? undefined,
    fileSizeBytes: dto.fileSizeBytes ?? undefined,
    url: dto.url ?? undefined,
  }
}

export function toSubmission(dto: HomeworkSubmissionResponse): Submission {
  return {
    id: dto.id,
    homeworkId: dto.homeworkId,
    answer: dto.answer ?? undefined,
    status: dto.status,
    submittedAt: dto.submittedAt ?? undefined,
    grade: dto.grade ?? undefined,
    feedback: dto.feedback ?? undefined,
    feedbackAt: dto.feedbackAt ?? undefined,
    attachments: dto.attachments.map(toSubmissionAttachment),
  }
}
