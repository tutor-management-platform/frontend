import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { Edit2Icon } from 'lucide-react'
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
  DialogTrigger,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from '@/shared/ui'
import { useEditHomework } from '../api/mutations'
import type { Homework, HomeworkStatus } from '@/entities/homework'

interface EditHomeworkDialogProps {
  homework: Homework
  children?: React.ReactNode
}

export function EditHomeworkDialog({ homework, children }: EditHomeworkDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const editMutation = useEditHomework()

  const form = useForm({
    defaultValues: {
      title: homework.title,
      description: homework.description || '',
      status: homework.status,
      dueDate: homework.dueDate ? homework.dueDate.slice(0, 10) : '',
    },
    validators: {
      onChange({ value }) {
        if (!value.title) return 'Title is required'
        return undefined
      },
    },
    onSubmit: async ({ value }) => {
      try {
        await editMutation.mutateAsync({
          path: { homework_id: homework.id },
          body: {
            title: value.title,
            description: value.description || undefined,
            status: value.status,
            dueDate: value.dueDate ? `${value.dueDate.slice(0, 10)}T00:00:00Z` : undefined,
          },
        })
        setOpen(false)
      } catch {
        // Handled globally
      }
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) {
          form.reset({
            title: homework.title,
            description: homework.description || '',
            status: homework.status,
            dueDate: homework.dueDate ? homework.dueDate.slice(0, 10) : '',
          })
        }
      }}
    >
      <DialogTrigger
        render={
          children || (
            <Button variant="ghost" size="icon" className="size-8">
              <Edit2Icon className="size-4" />
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Homework</DialogTitle>
          <DialogDescription>Update homework details for {homework.studentName || 'this student'}.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            <form.Field name="title">
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>Title</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      placeholder="e.g. Grammar Exercises"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={invalid || undefined}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="description">
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>Description (Optional)</FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      rows={3}
                      placeholder="Add details about the homework..."
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={invalid || undefined}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <form.Field name="status">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>Status</FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => field.handleChange(value as HomeworkStatus)}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TODO">To Do</SelectItem>
                        <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                        <SelectItem value="COMPLETED">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>

              <form.Field name="dueDate">
                {(field) => {
                  const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                  return (
                    <Field data-invalid={invalid || undefined}>
                      <FieldLabel htmlFor={field.name}>Due Date (Optional)</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="date"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={invalid || undefined}
                      />
                      {invalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>
            </div>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              Cancel
            </DialogClose>
            <form.Subscribe selector={(state) => ({
              isSubmitting: state.isSubmitting,
              title: state.values.title
            })}>
              {({ isSubmitting, title }) => {
                const isValid = title.trim().length > 0;
                return (
                  <Button type="submit" disabled={!isValid || isSubmitting || editMutation.isPending}>
                    {(isSubmitting || editMutation.isPending) && <Spinner data-icon="inline-start" />}
                    Save Changes
                  </Button>
                )
              }}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
