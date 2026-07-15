import { useMemo, useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { PencilIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Workspace } from '@/entities/workspace'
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
import { CURRENCIES, workspaceFormSchema } from '@/entities/workspace'
import { useUpdateWorkspace } from '../api/mutations'

export function EditWorkspaceDialog({ workspace }: { workspace: Workspace }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const updateWorkspace = useUpdateWorkspace(workspace.id)
  const schema = useMemo(() => workspaceFormSchema(t), [t])

  // Keep the workspace's real currency selectable even if it isn't one of the
  // offered CURRENCIES — otherwise editing another field would reset it.
  const currencyOptions =
    workspace.currency && !(CURRENCIES as readonly string[]).includes(workspace.currency)
      ? [workspace.currency, ...CURRENCIES]
      : CURRENCIES

  const defaultValues = {
    name: workspace.name,
    description: workspace.description ?? '',
    lessonPrice: workspace.lessonPrice != null ? String(workspace.lessonPrice) : '',
    currency: workspace.currency ?? 'EUR',
  }

  const form = useForm({
    defaultValues,
    validators: { onMount: schema, onChange: schema },
    onSubmit: async ({ value }) => {
      try {
        await updateWorkspace.mutateAsync({
          name: value.name.trim(),
          // Send the trimmed string (even when empty) so clearing the field
          // actually clears it — `undefined` would be dropped from the PATCH
          // body and the old description would persist.
          description: value.description.trim(),
          lessonPrice: value.lessonPrice ? Number(value.lessonPrice) : undefined,
          currency: value.lessonPrice ? value.currency : undefined,
        })
        toast.success(t('workspaces.edit.success'))
        setOpen(false)
      } catch {
        // toasted by the axios interceptor
      }
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        form.reset()
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline">
            <PencilIcon data-icon="inline-start" />
            {t('workspaces.edit.trigger')}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('workspaces.edit.title')}</DialogTitle>
          <DialogDescription>{t('workspaces.edit.description')}</DialogDescription>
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
            <form.Field name="name">
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>
                      {t('workspaces.create.fields.name')}
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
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
                    <FieldLabel htmlFor={field.name}>
                      {t('workspaces.create.fields.description')}
                    </FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      rows={3}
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
              <form.Field name="lessonPrice">
                {(field) => {
                  const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                  return (
                    <Field data-invalid={invalid || undefined}>
                      <FieldLabel htmlFor={field.name}>
                        {t('workspaces.create.fields.lessonPrice')}
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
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

              <form.Field name="currency">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      {t('workspaces.create.fields.currency')}
                    </FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => field.handleChange(String(value) as typeof field.state.value)}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {currencyOptions.map((currency) => (
                          <SelectItem key={currency} value={currency}>
                            {currency}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>
            </div>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('workspaces.create.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => state.canSubmit}>
              {(canSubmit) => (
                <Button type="submit" disabled={!canSubmit || updateWorkspace.isPending}>
                  {updateWorkspace.isPending && <Spinner data-icon="inline-start" />}
                  {t('workspaces.edit.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
