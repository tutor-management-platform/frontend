import { useState } from 'react'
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
  Spinner,
} from '@/shared/ui'
import { useAddStudent } from '../api/mutations'

export function AddStudentDialog() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const addStudent = useAddStudent()

  const form = useForm({
    defaultValues: { email: '' },
    validators: {
      onChange: z.object({
        email: z.string().trim().min(1, 'Email is required').email('Enter a valid email'),
      }),
    },
    onSubmit: async ({ value }) => {
      try {
        await addStudent.mutateAsync({ email: value.email.trim() })
        toast.success(t('students.add.success' as any))
        setOpen(false)
        form.reset()
      } catch (error) {
        console.error('Failed to add student:', error)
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
          <Button>
            <PlusIcon data-icon="inline-start" />
            {t('students.add.trigger' as any)}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('students.add.title' as any)}</DialogTitle>
          <DialogDescription>{t('students.add.description' as any)}</DialogDescription>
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
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>
                      {t('students.add.fields.email' as any)}
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="email"
                      placeholder={t('students.add.fields.emailPlaceholder' as any)}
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
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('students.add.cancel' as any)}
            </DialogClose>
            <form.Subscribe selector={(state) => state.canSubmit}>
              {(canSubmit) => (
                <Button type="submit" disabled={!canSubmit || addStudent.isPending}>
                  {addStudent.isPending && <Spinner data-icon="inline-start" />}
                  {t('students.add.submit' as any)}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
