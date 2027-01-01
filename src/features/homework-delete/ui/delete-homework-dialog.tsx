import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2Icon } from 'lucide-react'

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
import type { HomeworkSummary } from '@/entities/homework'
import { useDeleteHomework } from '../api/mutations'

interface DeleteHomeworkDialogProps {
  homework: HomeworkSummary
  children?: ReactNode
  onDeleted?: () => void
}

export function DeleteHomeworkDialog({ homework, children, onDeleted }: DeleteHomeworkDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const deleteMutation = useDeleteHomework()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          (children || (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
              aria-label={t('homeworks.delete.trigger', { title: homework.title })}
            >
              <Trash2Icon className="size-4" />
            </Button>
          )) as ReactElement
        }
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('homeworks.delete.title')}</DialogTitle>
          <DialogDescription>
            {t('homeworks.delete.description', { title: homework.title })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="pt-4">
          <DialogClose render={<Button variant="outline" type="button" />}>
            {t('common.cancel')}
          </DialogClose>
          <Button
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() =>
              deleteMutation.mutate(homework.id, {
                onSuccess: () => {
                  setOpen(false)
                  onDeleted?.()
                },
              })
            }
          >
            {deleteMutation.isPending && <Spinner data-icon="inline-start" />}
            {t('homeworks.delete.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
