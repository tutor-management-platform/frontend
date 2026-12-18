import { useMemo, useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { handleApiError, isBadRequestError } from '@/shared/api'
import {
  Button,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Spinner,
} from '@/shared/ui'
import { useChangePassword } from '../api/mutations'
import { changePasswordFormSchema } from '../model/schema'

const fieldInvalid = (meta: { isTouched: boolean; errors: unknown[] }) =>
  meta.isTouched && meta.errors.length > 0

const emptyValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

// The form mirrors the backend rules, so a 400 can only mean the current
// password is wrong; it stays on that field until the field is edited.
export function ChangePasswordForm() {
  const { t } = useTranslation()
  const change = useChangePassword()
  const [showPasswords, setShowPasswords] = useState(false)
  const [currentRejected, setCurrentRejected] = useState(false)
  const schema = useMemo(() => changePasswordFormSchema(t), [t])

  const form = useForm({
    defaultValues: emptyValues,
    validators: { onChange: schema },
    onSubmit: ({ value, formApi }) => {
      change.mutate(
        { currentPassword: value.currentPassword, newPassword: value.newPassword },
        {
          onSuccess: () => {
            formApi.reset(emptyValues)
            setShowPasswords(false)
            toast.success(t('settings.security.password.changed'))
          },
          onError: (error) => {
            if (isBadRequestError(error)) setCurrentRejected(true)
            else handleApiError(error)
          },
        },
      )
    },
  })

  const type = showPasswords ? 'text' : 'password'

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="max-w-md gap-5">
        <form.Field name="currentPassword">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta) || currentRejected
            return (
              <Field data-invalid={invalid || undefined}>
                <FieldLabel htmlFor={field.name}>{t('settings.security.password.current')}</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type={type}
                  autoComplete="current-password"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    setCurrentRejected(false)
                    field.handleChange(event.target.value)
                  }}
                  aria-invalid={invalid || undefined}
                />
                {currentRejected ? (
                  <FieldError>{t('settings.security.password.errors.incorrect')}</FieldError>
                ) : (
                  invalid && <FieldError errors={field.state.meta.errors} />
                )}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="newPassword">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta)
            return (
              <Field data-invalid={invalid || undefined}>
                <FieldLabel htmlFor={field.name}>{t('settings.security.password.new')}</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id={field.name}
                    name={field.name}
                    type={type}
                    autoComplete="new-password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={invalid || undefined}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      type="button"
                      size="icon-xs"
                      aria-label={t(
                        showPasswords
                          ? 'settings.security.password.hide'
                          : 'settings.security.password.show',
                      )}
                      aria-pressed={showPasswords}
                      onClick={() => setShowPasswords((value) => !value)}
                    >
                      {showPasswords ? <EyeOffIcon /> : <EyeIcon />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="confirmPassword">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta)
            return (
              <Field data-invalid={invalid || undefined}>
                <FieldLabel htmlFor={field.name}>{t('settings.security.password.confirm')}</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type={type}
                  autoComplete="new-password"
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

        <div>
          <form.Subscribe selector={(state) => [state.canSubmit, state.isDefaultValue] as const}>
            {([canSubmit, isDefaultValue]) => (
              <Button type="submit" disabled={!canSubmit || isDefaultValue || change.isPending}>
                {change.isPending && <Spinner data-icon="inline-start" />}
                {t('settings.security.password.submit')}
              </Button>
            )}
          </form.Subscribe>
        </div>
      </FieldGroup>
    </form>
  )
}
