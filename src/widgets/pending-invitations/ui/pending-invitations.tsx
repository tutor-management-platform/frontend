import { MailPlusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { invitationDelivery, isAlreadyInvited, usePendingInvitations } from '@/entities/invitation'
import type { Invitation, InvitationDelivery } from '@/entities/invitation'
import { useTimezone, useUserLocale } from '@/entities/user'
import { RevokeInvitationDialog } from '@/features/invitation-revoke'
import { useInviteStudent } from '@/features/student-invite'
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
  const invitations = usePendingInvitations()

  if (invitations.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>{t('students.invitations.loadFailed')}</AlertTitle>
      </Alert>
    )
  }
  if (!invitations.data || invitations.data.length === 0) return null

  const title = t('students.invitations.title')
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul aria-label={title} className="flex flex-col divide-y">
          {invitations.data.map((invitation) => (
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
      {(delivery === 'failed' || delivery === 'expired') && (
        <InviteAgainButton email={invitation.email} />
      )}
      <RevokeInvitationDialog invitation={invitation} />
    </li>
  )
}

function InviteAgainButton({ email }: { email: string }) {
  const { t } = useTranslation()
  const invite = useInviteStudent()

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={invite.isPending}
      onClick={() =>
        invite.mutate(email, {
          onSuccess: () => toast.success(t('students.invite.success', { email })),
          onError: (error) => {
            if (isAlreadyInvited(error)) toast.error(t('students.invite.alreadyInvited'))
            else handleApiError(error)
          },
        })
      }
    >
      {invite.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <MailPlusIcon data-icon="inline-start" />
      )}
      {t('students.invitations.inviteAgain')}
    </Button>
  )
}
