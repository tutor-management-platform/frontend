export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED'

// How the tutor sees an invitation's email: delivered, failed, still on its way
// (the background send has not reported yet), or past its seven days.
export type InvitationDelivery = 'sent' | 'failed' | 'sending' | 'expired'

export interface Invitation {
  id: string
  email: string
  status: InvitationStatus
  expired: boolean
  expiresAt: string
  lastSentAt?: string
  sendFailedAt?: string
  createdAt: string
}

export interface InvitationPreview {
  tutorName: string
  tutorPhotoUrl?: string
  email: string
  status: InvitationStatus
  expired: boolean
  expiresAt: string
  isOpen: boolean
}
