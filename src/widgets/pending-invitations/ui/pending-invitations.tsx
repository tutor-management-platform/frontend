import { RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { invitationDelivery, isResendCooldown, useInvitations } from '@/entities/invitation'
import type { Invitation, InvitationDelivery } from '@/entities/invitation'
import { useTimezone, useUserLocale } from '@/entities/user'
import { useResendInvitation } from '@/features/invitation-resend'
import { RevokeInvitationDialog } from '@/features/invitation-revoke'
import { handleApiError } from '@/shared/api'
import { formatDate } from '@/shared/lib'
import {
  Alert,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/shared/ui'

const BADGE: Record<InvitationDelivery, 'secondary' | 'destructive' | 'outline'> = {
  sent: 'secondary',
  sending: 'secondary',
  failed: 'destructive',
  expired: 'outline',
}

export function PendingInvitations() {
  const { t } = useTranslation()
  const invitations = useInvitations()

  if (invitations.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>{t('students.invitations.loadFailed')}</AlertTitle>
      </Alert>
    )
  }
  if (!invitations.data || invitations.data.content.length === 0) return null

  const title = t('students.invitations.title')
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul aria-label={title} className="flex flex-col divide-y">
          {invitations.data.content.map((invitation) => (
            <InvitationRow key={invitation.id} invitation={invitation} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function InvitationRow({ invitation }: { invitation: Invitation }) {
  const { t } = useTranslation()
  const timezone = useTimezone()
  const locale = useUserLocale()
  const resend = useResendInvitation()
  const delivery = invitationDelivery(invitation)

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-sm font-medium">{invitation.email}</p>
        <p className="text-muted-foreground text-xs">
          {t('students.invitations.expires', {
            date: formatDate(invitation.expiresAt, timezone, locale, { dateStyle: 'medium' }),
          })}
        </p>
      </div>
      <Badge variant={BADGE[delivery]}>{t(`students.invitations.delivery.${delivery}`)}</Badge>
      <Button
        variant="ghost"
        size="sm"
        disabled={resend.isPending}
        onClick={() =>
          resend.mutate(invitation.id, {
            onSuccess: () => toast.success(t('students.invitations.resent')),
            onError: (error) => {
              if (isResendCooldown(error)) toast.error(t('students.invitations.cooldown'))
              else handleApiError(error)
            },
          })
        }
      >
        {resend.isPending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <RefreshCwIcon data-icon="inline-start" />
        )}
        {t('students.invitations.resend')}
      </Button>
      <RevokeInvitationDialog invitation={invitation} />
    </li>
  )
}
