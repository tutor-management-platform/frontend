import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckIcon, PaperclipIcon, PlusIcon } from 'lucide-react'

import { MaterialPickerList } from '@/entities/material'
import type { Material } from '@/entities/material'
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
import { useAttachMaterial } from '../api/mutations'

interface AttachMaterialDialogProps {
  workspaceId: string
  attachedIds: string[]
}

export function AttachMaterialDialog({ workspaceId, attachedIds }: AttachMaterialDialogProps) {
  const { t } = useTranslation()

  const [open, setOpen] = useState(false)
  const [justAttached, setJustAttached] = useState<string[]>([])

  const attachMutation = useAttachMaterial(workspaceId)

  const attached = new Set([...attachedIds, ...justAttached])

  function attach(material: Material) {
    attachMutation.mutate(material.id, {
      onSuccess: () => setJustAttached((current) => [...current, material.id]),
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) setJustAttached([])
      }}
    >
      <DialogTrigger
        render={
          <Button size="sm">
            <PlusIcon data-icon="inline-start" />
            {t('workspaceMaterials.attach.trigger')}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('workspaceMaterials.attach.title')}</DialogTitle>
          <DialogDescription>{t('workspaceMaterials.attach.description')}</DialogDescription>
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
                onClick={() => attach(material)}
              >
                {isBusy ? (
                  <Spinner data-icon="inline-start" />
                ) : isAttached ? (
                  <CheckIcon data-icon="inline-start" />
                ) : (
                  <PaperclipIcon data-icon="inline-start" />
                )}
                {isAttached
                  ? t('workspaceMaterials.attach.attached')
                  : t('workspaceMaterials.attach.submit')}
              </Button>
            )
          }}
        />

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline">{t('workspaceMaterials.attach.done')}</Button>}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
