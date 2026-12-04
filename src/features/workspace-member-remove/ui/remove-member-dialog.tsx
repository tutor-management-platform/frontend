import { useState } from 'react'
import { UserMinusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { WorkspaceMember } from '@/entities/workspace'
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
import { useRemoveMember } from '../api/mutations'

interface RemoveMemberDialogProps {
  workspaceId: string
  member: WorkspaceMember
}

// Removing takes access away; it does not delete anything the student did, so
// the confirmation never says it does (LMN-228 keeps the membership history).
export function RemoveMemberDialog({ workspaceId, member }: RemoveMemberDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const removeMember = useRemoveMember(workspaceId)
  const name = member.fullName

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-11 shrink-0"
            aria-label={t('workspaceMembers.remove.trigger', { name })}
          >
            <UserMinusIcon />
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('workspaceMembers.remove.title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('workspaceMembers.remove.description', { name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={removeMember.isPending}
            onClick={() =>
              removeMember.mutate(member.tutorStudentId, {
                onSuccess: () => {
                  toast.success(t('workspaceMembers.remove.success', { name }))
                  setOpen(false)
                },
              })
            }
          >
            {removeMember.isPending && <Spinner data-icon="inline-start" />}
            {t('workspaceMembers.remove.submit')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
