import { useState } from 'react'
import { ArchiveIcon, ArchiveRestoreIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Workspace } from '@/entities/workspace'
import {
  AlertDialog,
  AlertDialogAction,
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
import { useActivateWorkspace, useArchiveWorkspace } from '../api/mutations'

// Archive needs a confirm (hides the workspace from the active list); activate
// is harmless and fires straight away.
export function WorkspaceArchiveActions({ workspace }: { workspace: Workspace }) {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const archive = useArchiveWorkspace(workspace.id)
  const activate = useActivateWorkspace(workspace.id)

  if (workspace.status === 'ARCHIVED') {
    return (
      <Button
        variant="outline"
        disabled={activate.isPending}
        onClick={() =>
          activate.mutate(undefined, {
            onSuccess: () => toast.success(t('workspaces.activate.success')),
          })
        }
      >
        {activate.isPending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <ArchiveRestoreIcon data-icon="inline-start" />
        )}
        {t('workspaces.activate.trigger')}
      </Button>
    )
  }

  return (
    <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="destructive" disabled={archive.isPending}>
            {archive.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <ArchiveIcon data-icon="inline-start" />
            )}
            {t('workspaces.archive.trigger')}
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('workspaces.archive.confirmTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('workspaces.archive.confirmDescription', { name: workspace.name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('workspaces.archive.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              setConfirmOpen(false)
              archive.mutate(undefined, {
                onSuccess: () => toast.success(t('workspaces.archive.success')),
              })
            }}
          >
            {t('workspaces.archive.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
