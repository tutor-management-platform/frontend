import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { Edit2Icon } from 'lucide-react'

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
  FieldDescription,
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
import type { Homework, HomeworkStatus } from '@/entities/homework'
import { useEditHomework } from '../api/mutations'

const STATUSES: readonly HomeworkStatus[] = ['TODO', 'IN_PROGRESS', 'COMPLETED']

interface EditHomeworkDialogProps {
  homework: Homework
  children?: ReactNode
  onSaved?: (homework: Homework) => void
}

function valuesOf(homework: Homework) {
  return {
    title: homework.title,
    description: homework.description,
    status: homework.status,
    // <input type="date"> speaks YYYY-MM-DD, the API speaks ISO instants.
    dueDate: homework.dueDate ? homework.dueDate.slice(0, 10) : '',
  }
}

export function EditHomeworkDialog({ homework, children, onSaved }: EditHomeworkDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const editMutation = useEditHomework()

  const form = useForm({
    defaultValues: valuesOf(homework),
    onSubmit: async ({ value }) => {
      try {
        const changes = {
          title: value.title,
          description: value.description,
          status: value.status,
          dueDate: value.dueDate ? `${value.dueDate}T00:00:00Z` : undefined,
        }
        await editMutation.mutateAsync({ path: { homework_id: homework.id }, body: changes })
        setOpen(false)
        // The API answers 204, so the saved homework is what was sent.
        onSaved?.({ ...homework, ...changes, updatedAt: new Date().toISOString() })
      } catch {
        // The mutation's onError owns the toast.
      }
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) form.reset(valuesOf(homework))
      }}
    >
      <DialogTrigger
        render={
          (children || (
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={t('homeworks.edit.trigger', { title: homework.title })}
            >
              <Edit2Icon className="size-4" />
            </Button>
          )) as ReactElement
        }
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('homeworks.edit.title')}</DialogTitle>
          <DialogDescription>
            {t('homeworks.edit.description', { title: homework.title })}
          </DialogDescription>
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
            <form.Field
              name="title"
              validators={{
                // FieldError renders `{ message }` objects, so validators speak that shape.
                onChange: ({ value }) =>
                  value.trim() ? undefined : { message: t('homeworks.edit.errors.titleRequired') },
              }}
            >
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>
                      {t('homeworks.create.fields.title')}
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      placeholder={t('homeworks.create.fields.titlePlaceholder')}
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
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>
                    {t('homeworks.create.fields.description')}
                  </FieldLabel>
                  <Textarea
                    id={field.name}
                    name={field.name}
                    rows={3}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  <FieldDescription>
                    {t('homeworks.create.fields.descriptionHint')}
                  </FieldDescription>
                </Field>
              )}
            </form.Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <form.Field name="status">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      {t('homeworks.create.fields.status')}
                    </FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => field.handleChange(value as HomeworkStatus)}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {t(`homeworks.status.${status}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>

              <form.Field name="dueDate">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      {t('homeworks.create.fields.dueDate')}
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="date"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                    />
                  </Field>
                )}
              </form.Field>
            </div>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('common.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => state.canSubmit}>
              {(canSubmit) => (
                <Button type="submit" disabled={!canSubmit || editMutation.isPending}>
                  {editMutation.isPending && <Spinner data-icon="inline-start" />}
                  {t('homeworks.edit.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
