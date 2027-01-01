import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Edit2Icon, RefreshCwIcon } from 'lucide-react'

import {
  Alert,
  AlertTitle,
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
  Skeleton,
  Spinner,
  Textarea,
} from '@/shared/ui'
import {
  HomeworkDeadlineField,
  deadlineInstant,
  deadlineMessage,
  deadlineProblem,
  deadlineValue,
  homeworkQueryOptions,
} from '@/entities/homework'
import type { Homework, HomeworkStatus, HomeworkSummary } from '@/entities/homework'
import { useTimezone } from '@/entities/user'
import type { UpdateHomeworkRequest } from '@/shared/api'
import { useEditHomework } from '../api/mutations'

const STATUSES: readonly HomeworkStatus[] = ['TODO', 'IN_PROGRESS', 'COMPLETED']

interface EditHomeworkDialogProps {
  homework: HomeworkSummary
  children?: ReactNode
}

function valuesOf(homework: Homework, timezone: string) {
  return {
    title: homework.title,
    description: homework.description,
    status: homework.status,
    deadline: deadlineValue(homework.dueDate, timezone),
  }
}

export function EditHomeworkDialog({ homework, children }: EditHomeworkDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  // A row of the list has no description: the form waits for the whole
  // homework, so a save can never replace the description with an empty one.
  const homeworkQuery = useQuery({ ...homeworkQueryOptions(homework.id), enabled: open })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
        {homeworkQuery.data ? (
          <EditHomeworkForm homework={homeworkQuery.data} onSaved={() => setOpen(false)} />
        ) : (
          <>
            {homeworkQuery.isError ? (
              <Alert variant="destructive">
                <AlertTitle>{t('homeworks.details.error.title')}</AlertTitle>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-fit"
                  onClick={() => void homeworkQuery.refetch()}
                >
                  <RefreshCwIcon data-icon="inline-start" />
                  {t('common.retry')}
                </Button>
              </Alert>
            ) : (
              <div className="flex flex-col gap-5" aria-hidden>
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            )}
            <EditHomeworkFooter disabled />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditHomeworkFooter({
  disabled,
  pending = false,
}: {
  disabled: boolean
  pending?: boolean
}) {
  const { t } = useTranslation()
  return (
    <DialogFooter className="mt-6">
      <DialogClose render={<Button variant="outline" type="button" />}>
        {t('common.cancel')}
      </DialogClose>
      <Button type="submit" disabled={disabled}>
        {pending && <Spinner data-icon="inline-start" />}
        {t('homeworks.edit.submit')}
      </Button>
    </DialogFooter>
  )
}

function EditHomeworkForm({ homework, onSaved }: { homework: Homework; onSaved: () => void }) {
  const { t } = useTranslation()
  const editMutation = useEditHomework()
  const timezone = useTimezone()

  const form = useForm({
    defaultValues: valuesOf(homework, timezone),
    onSubmit: async ({ value }) => {
      try {
        const changes: UpdateHomeworkRequest = {
          title: value.title,
          description: value.description,
          status: value.status,
        }
        // An absent key keeps the stored deadline, null removes it; so an
        // untouched deadline is not sent and cannot drift.
        const initial = deadlineValue(homework.dueDate, timezone)
        if (value.deadline.date !== initial.date || value.deadline.time !== initial.time) {
          changes.dueDate = deadlineInstant(value.deadline, timezone)
        }
        await editMutation.mutateAsync({ path: { homework_id: homework.id }, body: changes })
        onSaved()
      } catch {
        // The mutation's onError owns the toast.
      }
    },
  })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        // An impossible or half-typed date reads as '' and would save "no deadline".
        if (!event.currentTarget.reportValidity()) return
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
                <FieldLabel htmlFor={field.name}>{t('homeworks.create.fields.title')}</FieldLabel>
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
              <FieldDescription>{t('homeworks.create.fields.descriptionHint')}</FieldDescription>
            </Field>
          )}
        </form.Field>

        <form.Field name="status">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>{t('homeworks.create.fields.status')}</FieldLabel>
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

        <form.Field
          name="deadline"
          validators={{
            onChange: ({ value }) => {
              const problem = deadlineProblem(value, timezone)
              return problem ? { message: deadlineMessage(t, problem) } : undefined
            },
          }}
        >
          {(field) => (
            <HomeworkDeadlineField
              id={field.name}
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              error={field.state.meta.errors[0]?.message}
            />
          )}
        </form.Field>
      </FieldGroup>

      <form.Subscribe selector={(state) => state.canSubmit}>
        {(canSubmit) => (
          <EditHomeworkFooter
            disabled={!canSubmit || editMutation.isPending}
            pending={editMutation.isPending}
          />
        )}
      </form.Subscribe>
    </form>
  )
}
