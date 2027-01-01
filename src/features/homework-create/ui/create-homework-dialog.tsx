import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { PlusIcon } from 'lucide-react'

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
import { useAllWorkspaces } from '@/entities/workspace'
import { useTimezone } from '@/entities/user'
import {
  HomeworkDeadlineField,
  NO_DEADLINE,
  deadlineInstant,
  deadlineMessage,
  deadlineProblem,
} from '@/entities/homework'
import type { DeadlineValue, HomeworkStatus } from '@/entities/homework'
import { useCreateHomework } from '../api/mutations'

const STATUSES: readonly HomeworkStatus[] = ['TODO', 'IN_PROGRESS', 'COMPLETED']

interface CreateHomeworkDialogProps {
  /** Pre-selected workspace; when set the picker is dropped from the form. */
  workspaceId?: string
  children?: ReactNode
}

export function CreateHomeworkDialog({ workspaceId, children }: CreateHomeworkDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const createMutation = useCreateHomework()
  const timezone = useTimezone()
  // Only needed when the caller has not scoped us to one workspace.
  const workspacesQuery = useAllWorkspaces('ACTIVE')

  const form = useForm({
    defaultValues: {
      title: '',
      description: '',
      workspaceId: workspaceId ?? '',
      status: 'TODO' as HomeworkStatus,
      deadline: NO_DEADLINE as DeadlineValue,
    },
    onSubmit: async ({ value }) => {
      try {
        await createMutation.mutateAsync({
          title: value.title,
          description: value.description,
          workspaceId: value.workspaceId,
          status: value.status,
          dueDate: deadlineInstant(value.deadline, timezone) ?? undefined,
        })
        setOpen(false)
        form.reset()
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
        if (!nextOpen) form.reset()
      }}
    >
      <DialogTrigger
        render={
          (children || (
            <Button size="sm">
              <PlusIcon data-icon="inline-start" />
              {t('homeworks.create.trigger')}
            </Button>
          )) as ReactElement
        }
      />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('homeworks.create.title')}</DialogTitle>
          <DialogDescription>{t('homeworks.create.description')}</DialogDescription>
        </DialogHeader>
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
            {!workspaceId && (
              <form.Field
                name="workspaceId"
                validators={{
                  // FieldError renders `{ message }` objects, so validators speak that shape.
                  onChange: ({ value }) =>
                    value ? undefined : { message: t('homeworks.create.errors.workspaceRequired') },
                }}
              >
                {(field) => {
                  const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                  const selected = workspacesQuery.data?.find((w) => w.id === field.state.value)
                  return (
                    <Field data-invalid={invalid || undefined}>
                      <FieldLabel htmlFor={field.name}>
                        {t('homeworks.create.fields.workspace')}
                      </FieldLabel>
                      <Select
                        value={field.state.value}
                        onValueChange={(value) => field.handleChange(value as string)}
                      >
                        <SelectTrigger id={field.name} className="w-full">
                          <span
                            data-slot="select-value"
                            className="flex flex-1 items-center gap-1.5 text-left line-clamp-1"
                          >
                            {field.state.value ? (
                              (selected?.name ?? field.state.value)
                            ) : (
                              <span className="text-muted-foreground">
                                {t('homeworks.create.fields.workspacePlaceholder')}
                              </span>
                            )}
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          {workspacesQuery.data?.map((workspace) => (
                            <SelectItem key={workspace.id} value={workspace.id}>
                              {workspace.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {invalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>
            )}

            <form.Field
              name="title"
              validators={{
                onChange: ({ value }) =>
                  value.trim() ? undefined : { message: t('homeworks.create.errors.titleRequired') },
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

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('common.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => state.canSubmit}>
              {(canSubmit) => (
                <Button type="submit" disabled={!canSubmit || createMutation.isPending}>
                  {createMutation.isPending && <Spinner data-icon="inline-start" />}
                  {t('homeworks.create.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
