import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { PlusIcon } from 'lucide-react'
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
      onChange({ value }) {
        if (!value.email || !value.email.trim()) return 'Email is required'
        if (!/^\S+@\S+\.\S+$/.test(value.email)) return 'Enter a valid email'
        return undefined
      },
    },
    onSubmit: async ({ value }) => {
      try {
        await addStudent.mutateAsync({ email: value.email.trim() })
        toast.success(t('students.add.success'))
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
            {t('students.add.trigger')}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('students.add.title')}</DialogTitle>
          <DialogDescription>{t('students.add.description')}</DialogDescription>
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
                      {t('students.add.fields.email')}
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="email"
                      placeholder={t('students.add.fields.emailPlaceholder')}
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
              {t('students.add.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => ({
              isSubmitting: state.isSubmitting,
              email: state.values.email
            })}>
              {({ isSubmitting, email }) => {
                const isValid = email.trim().length > 0 && /^\S+@\S+\.\S+$/.test(email);
                return (
                  <Button type="submit" disabled={!isValid || isSubmitting || addStudent.isPending}>
                    {(isSubmitting || addStudent.isPending) && <Spinner data-icon="inline-start" />}
                    {t('students.add.submit')}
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
