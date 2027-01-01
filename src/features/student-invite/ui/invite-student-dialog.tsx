import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { MailPlusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { isAlreadyInvited } from '@/entities/invitation'
import { handleApiError, isConflictError } from '@/shared/api'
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
  Spinner,
} from '@/shared/ui'
import { useInviteStudent } from '../api/mutations'

export function InviteStudentDialog({ variant }: { variant?: 'default' | 'outline' }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [conflict, setConflict] = useState<string>()
  const inviteStudent = useInviteStudent()

  const schema = z.object({
    email: z
      .string()
      .trim()
      .min(1, t('students.invite.errors.required'))
      .email(t('students.invite.errors.invalid')),
  })

  const form = useForm({
    defaultValues: { email: '' },
    validators: { onChange: schema, onSubmit: schema },
    onSubmit: async ({ value }) => {
      const email = value.email.trim()
      try {
        await inviteStudent.mutateAsync(email)
        toast.success(t('students.invite.success', { email }))
        setOpen(false)
        form.reset()
      } catch (error) {
        if (isAlreadyInvited(error)) setConflict(t('students.invite.alreadyInvited'))
        else if (isConflictError(error)) setConflict(t('students.invite.alreadyInRoster'))
        else handleApiError(error)
      }
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) {
          form.reset()
          setConflict(undefined)
        }
      }}
    >
      <DialogTrigger
        render={
          <Button variant={variant}>
            <MailPlusIcon data-icon="inline-start" />
            {t('students.invite.trigger')}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('students.invite.title')}</DialogTitle>
          <DialogDescription>{t('students.invite.description')}</DialogDescription>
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
            <form.Field name="email">
              {(field) => {
                const invalid =
                  Boolean(conflict) ||
                  (field.state.meta.isTouched && field.state.meta.errors.length > 0)
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>
                      {t('students.invite.fields.email')}
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="email"
                      placeholder={t('students.invite.fields.emailPlaceholder')}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        setConflict(undefined)
                        field.handleChange(event.target.value)
                      }}
                      aria-invalid={invalid || undefined}
                    />
                    {conflict ? (
                      <FieldError>{conflict}</FieldError>
                    ) : (
                      invalid && <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                )
              }}
            </form.Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('students.invite.cancel')}
            </DialogClose>
            <form.Subscribe
              selector={(state) => ({
                isSubmitting: state.isSubmitting,
                canSubmit: state.canSubmit,
              })}
            >
              {({ isSubmitting, canSubmit }) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || isSubmitting || inviteStudent.isPending}
                >
                  {(isSubmitting || inviteStudent.isPending) && (
                    <Spinner data-icon="inline-start" />
                  )}
                  {t('students.invite.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
