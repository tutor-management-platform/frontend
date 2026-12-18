import type { AttachmentKind, AttachmentSource, HomeworkAttachmentResponse } from '@/shared/api'

export interface HomeworkAttachment {
  id: string
  kind: AttachmentKind
  source: AttachmentSource
  name?: string
  attachedAt: string
  mimeType?: string
  fileSizeBytes?: number
  url?: string
}

export function toHomeworkAttachment(dto: HomeworkAttachmentResponse): HomeworkAttachment {
  return {
    id: dto.id,
    kind: dto.kind,
    source: dto.source,
    name: dto.name ?? undefined,
    attachedAt: dto.attachedAt,
    mimeType: dto.mimeType ?? undefined,
    fileSizeBytes: dto.fileSizeBytes ?? undefined,
    url: dto.url ?? undefined,
  }
}

// A link without a label still needs something to show: its host reads better
// than the full URL.
export function attachmentLabel(attachment: Pick<HomeworkAttachment, 'name' | 'url'>): string {
  if (attachment.name) return attachment.name
  if (!attachment.url) return ''
  try {
    return new URL(attachment.url).host
  } catch {
    return attachment.url
  }
}
