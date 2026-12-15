import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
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
import { useDeactivateAccount } from '../api/mutations'

interface DeactivateAccountProps {
  /** Called once the API answered 204 — the caller signs the user out. */
  onDeactivated: () => void
}

// The confirm button is a plain Button, not AlertDialogAction: the dialog
// stays open with a spinner until the API answers, and on failure so the
// user can retry.
export function DeactivateAccount({ onDeactivated }: DeactivateAccountProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const deactivate = useDeactivateAccount()

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{t('settings.security.danger.deactivate.title')}</p>
        <p className="text-sm text-muted-foreground">
          {t('settings.security.danger.deactivate.description')}
        </p>
      </div>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogTrigger
          render={
            <Button variant="destructive" className="shrink-0">
              {t('settings.security.danger.deactivate.trigger')}
            </Button>
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('settings.security.danger.deactivate.confirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('settings.security.danger.deactivate.confirmDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deactivate.isPending}
              onClick={() =>
                deactivate.mutate(undefined, {
                  onSuccess: () => {
                    toast.success(t('settings.security.danger.deactivate.done'))
                    setOpen(false)
                    onDeactivated()
                  },
                })
              }
            >
              {deactivate.isPending && <Spinner data-icon="inline-start" />}
              {t('settings.security.danger.deactivate.submit')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
