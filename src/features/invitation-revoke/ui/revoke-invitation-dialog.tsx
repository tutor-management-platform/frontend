import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Invitation } from '@/entities/invitation'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Spinner,
} from '@/shared/ui'
import { useRevokeInvitation } from '../api/mutations'

export function RevokeInvitationDialog({ invitation }: { invitation: Invitation }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const revoke = useRevokeInvitation()

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="ghost" size="sm">
            {t('students.invitations.revoke')}
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('students.invitations.revokeTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('students.invitations.revokeDescription', { email: invitation.email })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={revoke.isPending}
            onClick={() =>
              revoke.mutate(invitation.id, {
                onSuccess: () => {
                  toast.success(t('students.invitations.revoked'))
                  setOpen(false)
                },
              })
            }
          >
            {revoke.isPending && <Spinner data-icon="inline-start" />}
            {t('students.invitations.revokeSubmit')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
