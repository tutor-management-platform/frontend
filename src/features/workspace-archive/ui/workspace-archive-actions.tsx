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
  Skeleton,
  Spinner,
} from '@/shared/ui'
import { useActivateWorkspace, useArchiveWorkspace } from '../api/mutations'
import { useUpcomingLessonsCount } from '../api/queries'

interface WorkspaceArchiveActionsProps {
  workspace: Workspace
  confirmOpen: boolean
  onConfirmOpenChange: (open: boolean) => void
}

// Archive needs a confirm (it deletes the upcoming lessons for good); activate
// is harmless and fires straight away. The page owns the open state, because a
// workspace that cannot be deleted leads here too.
export function WorkspaceArchiveActions({
  workspace,
  confirmOpen,
  onConfirmOpenChange,
}: WorkspaceArchiveActionsProps) {
  const { t } = useTranslation()
  const archive = useArchiveWorkspace(workspace.id)
  const activate = useActivateWorkspace(workspace.id)
  const upcoming = useUpcomingLessonsCount(workspace.id, confirmOpen)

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
    <AlertDialog open={confirmOpen} onOpenChange={onConfirmOpenChange}>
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
          <AlertDialogDescription render={<div />} className="flex w-full flex-col gap-2">
            <p>{t('workspaces.archive.confirmDescription', { name: workspace.name })}</p>
            <div aria-live="polite" className="min-h-10">
              {upcoming.isFetching ? (
                <Skeleton className="h-5 w-3/4" />
              ) : upcoming.isSuccess ? (
                t('workspaces.archive.upcoming', { count: upcoming.data })
              ) : (
                t('workspaces.archive.upcomingUnknown')
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('workspaces.archive.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            disabled={upcoming.isFetching}
            onClick={() => {
              onConfirmOpenChange(false)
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
