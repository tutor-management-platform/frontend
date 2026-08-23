import { useState, useMemo } from 'react'
import { useForm } from '@tanstack/react-form'
import { PlusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { useStudents } from '@/entities/student'
import { useCreateHomework } from '../api/mutations'
import type { HomeworkStatus } from '@/entities/homework'

interface CreateHomeworkDialogProps {
  children?: React.ReactNode
}

export function CreateHomeworkDialog({ children }: CreateHomeworkDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const createMutation = useCreateHomework()
  const studentsQuery = useStudents(0)

  const form = useForm({
    defaultValues: {
      title: '',
      description: '',
      tutorStudentId: '',
      status: 'TODO' as HomeworkStatus,
      dueDate: '',
    },
    validators: {
      onChange({ value }) {
        if (!value.title) return 'Title is required'
        if (!value.tutorStudentId) return 'Student is required'
        return undefined
      },
    },
    onSubmit: async ({ value }) => {
      try {
        await createMutation.mutateAsync({
          title: value.title,
          description: value.description || undefined,
          tutorStudentId: value.tutorStudentId,
          status: value.status,
          dueDate: value.dueDate ? `${value.dueDate}T00:00:00Z` : undefined,
        })
        setOpen(false)
        form.reset()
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
        if (!nextOpen) form.reset()
      }}
    >
      <DialogTrigger
        render={
          children || (
            <Button size="sm">
              <PlusIcon data-icon="inline-start" />
              Add Homework
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Homework</DialogTitle>
          <DialogDescription>Assign a new homework to a student.</DialogDescription>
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
            <form.Field name="tutorStudentId">
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>Student</FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => field.handleChange(value as string)}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <span data-slot="select-value" className="flex flex-1 text-left line-clamp-1 items-center gap-1.5">
                          {(() => {
                            const val = field.state.value;
                            if (!val) return <span className="text-muted-foreground">Select a student</span>;
                            const student = studentsQuery.data?.content.find((s) => s.id === val);
                            return student ? student.fullName : val;
                          })()}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {studentsQuery.data?.content.map((student) => (
                          <SelectItem key={student.id} value={student.id}>
                            {student.fullName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>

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
              title: state.values.title,
              tutorStudentId: state.values.tutorStudentId
            })}>
              {({ isSubmitting, title, tutorStudentId }) => {
                const isValid = title.trim().length > 0 && tutorStudentId.trim().length > 0;
                return (
                  <Button type="submit" disabled={!isValid || isSubmitting || createMutation.isPending}>
                    {(isSubmitting || createMutation.isPending) && <Spinner data-icon="inline-start" />}
                    Assign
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
