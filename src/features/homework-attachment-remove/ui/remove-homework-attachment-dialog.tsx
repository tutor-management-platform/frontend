import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2Icon } from 'lucide-react'

import { attachmentLabel } from '@/entities/homework'
import type { HomeworkAttachment } from '@/entities/homework'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Spinner,
} from '@/shared/ui'
import { useRemoveHomeworkAttachment } from '../api/mutations'

interface RemoveHomeworkAttachmentDialogProps {
  homeworkId: string
  attachment: HomeworkAttachment
}

// What removing costs depends on where the attachment came from: a one-off
// file is gone for good, a library material only leaves this homework.
function consequenceKey(attachment: HomeworkAttachment) {
  if (attachment.source === 'LIBRARY') return 'homeworks.attachments.remove.fromLibrary'
  if (attachment.kind === 'LINK') return 'homeworks.attachments.remove.link'
  return 'homeworks.attachments.remove.file'
}

export function RemoveHomeworkAttachmentDialog({
  homeworkId,
  attachment,
}: RemoveHomeworkAttachmentDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const removeMutation = useRemoveHomeworkAttachment(homeworkId)
  const name = attachmentLabel(attachment)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-8"
            aria-label={t('homeworks.attachments.remove.trigger', { name })}
          >
            <Trash2Icon className="size-4" />
          </Button>
        }
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('homeworks.attachments.remove.title')}</DialogTitle>
          <DialogDescription>{t(consequenceKey(attachment), { name })}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="pt-4">
          <DialogClose render={<Button variant="outline" type="button" />}>
            {t('common.cancel')}
          </DialogClose>
          <Button
            variant="destructive"
            disabled={removeMutation.isPending}
            onClick={() => removeMutation.mutate(attachment.id, { onSuccess: () => setOpen(false) })}
          >
            {removeMutation.isPending && <Spinner data-icon="inline-start" />}
            {t('homeworks.attachments.remove.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
