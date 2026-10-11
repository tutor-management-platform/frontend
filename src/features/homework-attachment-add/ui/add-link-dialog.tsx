import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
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
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Spinner,
} from '@/shared/ui'
import { useAttachHomeworkLink } from '../api/mutations'

const MAX_URL_LENGTH = 2048

interface AddLinkDialogProps {
  homeworkId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

function isWebUrl(value: string): boolean {
  const parsed = z.url({ protocol: /^https?$/ }).safeParse(value)
  return parsed.success
}

export function AddLinkDialog({ homeworkId, open, onOpenChange }: AddLinkDialogProps) {
  const { t } = useTranslation()
  const linkMutation = useAttachHomeworkLink(homeworkId)

  const form = useForm({
    defaultValues: { url: '', name: '' },
    onSubmit: async ({ value }) => {
      try {
        await linkMutation.mutateAsync({
          url: value.url.trim(),
          name: value.name.trim() || undefined,
        })
        closeAndReset(false)
      } catch {
        // The mutation's onError owns the toast.
      }
    },
  })

  function closeAndReset(nextOpen: boolean) {
    onOpenChange(nextOpen)
    if (!nextOpen) form.reset()
  }

  return (
    <Dialog open={open} onOpenChange={closeAndReset}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t('homeworks.attachments.link.title')}</DialogTitle>
          <DialogDescription>{t('homeworks.attachments.link.description')}</DialogDescription>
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
              name="url"
              validators={{
                onChange: ({ value }) => {
                  const url = value.trim()
                  if (!url) return { message: t('homeworks.attachments.link.errors.urlRequired') }
                  if (url.length > MAX_URL_LENGTH || !isWebUrl(url)) {
                    return { message: t('homeworks.attachments.link.errors.urlInvalid') }
                  }
                  return undefined
                },
              }}
            >
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor="homework-link-url">
                      {t('homeworks.attachments.link.url')}
                    </FieldLabel>
                    <Input
                      id="homework-link-url"
                      name={field.name}
                      type="url"
                      inputMode="url"
                      placeholder="https://"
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

            <form.Field name="name">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="homework-link-name">
                    {t('homeworks.attachments.link.name')}
                  </FieldLabel>
                  <Input
                    id="homework-link-name"
                    name={field.name}
                    maxLength={255}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  <FieldDescription>{t('homeworks.attachments.link.nameHint')}</FieldDescription>
                </Field>
              )}
            </form.Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('common.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => state.canSubmit}>
              {(canSubmit) => (
                <Button type="submit" disabled={!canSubmit || linkMutation.isPending}>
                  {linkMutation.isPending && <Spinner data-icon="inline-start" />}
                  {t('homeworks.attachments.link.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
