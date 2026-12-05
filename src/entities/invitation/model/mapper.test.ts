import { invitationPreviewResponse, invitationResponse } from '@/test/fixtures'
import { invitationDelivery, toInvitation, toInvitationPreview } from './mapper'

describe('toInvitation', () => {
  it('maps the wire shape and drops the nulls', () => {
    const invitation = toInvitation(invitationResponse({ sendFailedAt: null }))

    expect(invitation.email).toBe('john@example.com')
    expect(invitation.lastSentAt).toBe('2026-12-04T10:00:05Z')
    expect(invitation.sendFailedAt).toBeUndefined()
  })
})

describe('invitationDelivery', () => {
  it.each([
    ['sent', invitationResponse()],
    ['sending', invitationResponse({ lastSentAt: null })],
    ['failed', invitationResponse({ lastSentAt: null, sendFailedAt: '2026-12-04T10:00:05Z' })],
    ['expired', invitationResponse({ expired: true })],
  ])('is %s', (expected, dto) => {
    expect(invitationDelivery(toInvitation(dto))).toBe(expected)
  })

  it('reports a failure that came after an earlier send', () => {
    const dto = invitationResponse({ sendFailedAt: '2026-12-04T11:00:00Z' })

    expect(invitationDelivery(toInvitation(dto))).toBe('failed')
  })

  it('reports an expired invitation even when its send failed', () => {
    const dto = invitationResponse({ expired: true, sendFailedAt: '2026-12-04T11:00:00Z' })

    expect(invitationDelivery(toInvitation(dto))).toBe('expired')
  })
})

describe('toInvitationPreview', () => {
  it('keeps the tutor and the state', () => {
    const preview = toInvitationPreview(invitationPreviewResponse({ tutorPhotoUrl: null }))

    expect(preview.tutorName).toBe('Iryna Melnyk')
    expect(preview.tutorPhotoUrl).toBeUndefined()
    expect(preview.isOpen).toBe(true)
  })

  it('is not open once expired or answered', () => {
    expect(toInvitationPreview(invitationPreviewResponse({ expired: true })).isOpen).toBe(false)
    expect(toInvitationPreview(invitationPreviewResponse({ status: 'DECLINED' })).isOpen).toBe(
      false,
    )
  })
})
