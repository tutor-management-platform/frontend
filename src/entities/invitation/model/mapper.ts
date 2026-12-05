import type { InvitationPreviewResponse, InvitationResponse } from '@/shared/api'
import type { Invitation, InvitationDelivery, InvitationPreview } from './types'

export function toInvitation(dto: InvitationResponse): Invitation {
  return {
    id: dto.id,
    email: dto.email,
    status: dto.status,
    expired: dto.expired,
    expiresAt: dto.expiresAt,
    lastSentAt: dto.lastSentAt ?? undefined,
    sendFailedAt: dto.sendFailedAt ?? undefined,
    createdAt: dto.createdAt,
  }
}

export function toInvitationPreview(dto: InvitationPreviewResponse): InvitationPreview {
  return {
    tutorName: dto.tutorName,
    tutorPhotoUrl: dto.tutorPhotoUrl ?? undefined,
    email: dto.email,
    status: dto.status,
    expired: dto.expired,
    expiresAt: dto.expiresAt,
    isOpen: dto.status === 'PENDING' && !dto.expired,
  }
}

export function invitationDelivery(invitation: Invitation): InvitationDelivery {
  if (invitation.expired) return 'expired'
  if (invitation.sendFailedAt) return 'failed'
  if (invitation.lastSentAt) return 'sent'
  return 'sending'
}
