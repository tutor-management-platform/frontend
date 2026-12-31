import { useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Workspace } from '@/entities/workspace'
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
  Skeleton,
  Spinner,
} from '@/shared/ui'
import { useDeleteWorkspace } from '../api/mutations'
import { useWorkspaceDeletion } from '../api/queries'

interface DeleteWorkspaceDialogProps {
  workspace: Workspace
  /** Opens the confirmation of the archive, offered when the workspace has to stay. */
  onArchive: () => void
}

export function DeleteWorkspaceDialog({ workspace, onArchive }: DeleteWorkspaceDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const deletion = useWorkspaceDeletion(workspace.id, open)
  const deleteWorkspace = useDeleteWorkspace(workspace.id)

  const numbers = deletion.isFetching || deletion.isError ? undefined : deletion.data
  const blocked = numbers !== undefined && numbers.blockingLessons > 0
  const lost = numbers
    ? (['upcomingLessons', 'homeworks', 'submissions'] as const).filter((key) => numbers[key] > 0)
    : []

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // Closing would look like a cancel, but the request is already sent.
        if (!deleteWorkspace.isPending) setOpen(next)
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground max-md:size-11"
            aria-label={t('workspaces.delete.trigger')}
            title={t('workspaces.delete.trigger')}
          />
        }
      >
        <Trash2Icon />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t(blocked ? 'workspaces.delete.blockedTitle' : 'workspaces.delete.title')}
          </AlertDialogTitle>
          <AlertDialogDescription
            render={<div />}
            className="flex w-full flex-col gap-2 wrap-anywhere"
          >
            {!blocked && <p>{t('workspaces.delete.description', { name: workspace.name })}</p>}
            <div aria-live="polite" className="min-h-15">
              {deletion.isFetching ? (
                <Skeleton className="h-5 w-3/4" />
              ) : numbers === undefined ? (
                t('workspaces.delete.unknown')
              ) : blocked ? (
                <>
                  <p>{t('workspaces.delete.blocked', { count: numbers.blockingLessons })}</p>
                  {workspace.status === 'ACTIVE' && <p>{t('workspaces.delete.archiveHint')}</p>}
                </>
              ) : lost.length === 0 ? (
                t('workspaces.delete.nothingLost')
              ) : (
                <>
                  <p>{t('workspaces.delete.lost')}</p>
                  <ul className="text-foreground tabular-nums">
                    {lost.map((key) => (
                      <li key={key}>{t(`workspaces.delete.${key}`, { count: numbers[key] })}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="max-md:h-11" disabled={deleteWorkspace.isPending}>
            {t(blocked ? 'workspaces.delete.close' : 'common.cancel')}
          </AlertDialogCancel>
          {!blocked && (
            <Button
              variant="destructive"
              className="max-md:h-11"
              disabled={numbers === undefined || deleteWorkspace.isPending}
              onClick={() => deleteWorkspace.mutate()}
            >
              {deleteWorkspace.isPending && <Spinner data-icon="inline-start" />}
              {t('workspaces.delete.submit')}
            </Button>
          )}
          {blocked && workspace.status === 'ACTIVE' && (
            <Button
              className="max-md:h-11"
              onClick={() => {
                setOpen(false)
                onArchive()
              }}
            >
              {t('workspaces.delete.archive')}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
