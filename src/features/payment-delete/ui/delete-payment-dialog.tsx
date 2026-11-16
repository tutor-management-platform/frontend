import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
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
import { useDeletePayment } from '../api/mutations'

interface DeletePaymentDialogProps {
  paymentId: string
  summary: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeletePaymentDialog({ paymentId, summary, open, onOpenChange }: DeletePaymentDialogProps) {
  const { t } = useTranslation()
  const deleteMutation = useDeletePayment()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('finances.delete.title')}</DialogTitle>
          <DialogDescription>{t('finances.delete.description', { summary })}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="pt-4">
          <DialogClose render={<Button variant="outline" type="button" />}>
            {t('common.cancel')}
          </DialogClose>
          <Button
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() =>
              deleteMutation.mutate(paymentId, {
                onSuccess: () => {
                  toast.success(t('finances.delete.success'))
                  onOpenChange(false)
                },
              })
            }
          >
            {deleteMutation.isPending && <Spinner data-icon="inline-start" />}
            {t('finances.delete.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
