import { useTranslation } from 'react-i18next'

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
  Spinner,
} from '@/shared/ui'
import { useDeleteMaterial } from '../api/mutations'

interface DeleteMaterialDialogProps {
  material: Material
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeleteMaterialDialog({ material, open, onOpenChange }: DeleteMaterialDialogProps) {
  const { t } = useTranslation()
  const deleteMutation = useDeleteMaterial()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('materials.delete.title')}</DialogTitle>
          <DialogDescription>
            {t('materials.delete.description', { title: material.title })}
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
              deleteMutation.mutate(material.id, { onSuccess: () => onOpenChange(false) })
            }
          >
            {deleteMutation.isPending && <Spinner data-icon="inline-start" />}
            {t('materials.delete.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
