import { useState } from 'react'
import { Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/shared/ui'
import { useDeleteHomework } from '../api/mutations'
import type { Homework } from '@/entities/homework'

interface DeleteHomeworkDialogProps {
  homework: Homework
  children?: React.ReactNode
}

export function DeleteHomeworkDialog({ homework, children }: DeleteHomeworkDialogProps) {
  const [open, setOpen] = useState(false)
  const deleteMutation = useDeleteHomework()

  const handleDelete = () => {
    deleteMutation.mutate(homework.id, {
      onSuccess: () => setOpen(false),
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          children || (
            <Button variant="ghost" size="icon" className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive">
              <Trash2Icon className="size-4" />
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Delete Homework</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete the homework "{homework.title}"? 
            This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="pt-4">
          <DialogClose render={<Button variant="outline" type="button" />}>
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
