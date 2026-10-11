import { useTranslation } from 'react-i18next'
import { CheckIcon, PaperclipIcon } from 'lucide-react'

import { MaterialPickerList } from '@/entities/material'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Spinner,
} from '@/shared/ui'
import { useAttachHomeworkMaterial } from '../api/mutations'

interface PickMaterialDialogProps {
  homeworkId: string
  /** Library materials already on the homework, shown as attached. */
  attachedIds: readonly string[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PickMaterialDialog({
  homeworkId,
  attachedIds,
  open,
  onOpenChange,
}: PickMaterialDialogProps) {
  const { t } = useTranslation()
  const attachMutation = useAttachHomeworkMaterial(homeworkId)
  const attached = new Set(attachedIds)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('homeworks.attachments.library.title')}</DialogTitle>
          <DialogDescription>{t('homeworks.attachments.library.description')}</DialogDescription>
        </DialogHeader>

        <MaterialPickerList
          enabled={open}
          action={(material) => {
            const isAttached = attached.has(material.id)
            const isBusy = attachMutation.isPending && attachMutation.variables === material.id
            return (
              <Button
                variant={isAttached ? 'ghost' : 'outline'}
                size="sm"
                className="shrink-0"
                disabled={isAttached || isBusy}
                aria-label={t(
                  isAttached
                    ? 'homeworks.attachments.library.attachedLabel'
                    : 'homeworks.attachments.library.attachLabel',
                  { title: material.title },
                )}
                onClick={() => attachMutation.mutate(material.id)}
              >
                {isBusy ? (
                  <Spinner data-icon="inline-start" />
                ) : isAttached ? (
                  <CheckIcon data-icon="inline-start" />
                ) : (
                  <PaperclipIcon data-icon="inline-start" />
                )}
                {isAttached
                  ? t('homeworks.attachments.library.attached')
                  : t('homeworks.attachments.library.attach')}
              </Button>
            )
          }}
        />

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline">{t('homeworks.attachments.library.done')}</Button>}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
