import { useMemo } from 'react'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { User } from '@/entities/user'
import { handleApiError } from '@/shared/api'
import { LANGUAGES } from '@/shared/config'
import { showFieldErrors } from '@/shared/lib'
import {
  Button,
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
import { useUpdateProfile } from '../api/mutations'
import {
  profileFormSchema,
  profileFormValues,
  timezoneOptions,
  toUpdateRequest,
  type ProfileFormValues,
} from '../model/schema'
import { TimezoneInput } from './timezone-input'

const languageItems = LANGUAGES.map((language) => ({ value: language.code, label: language.name }))

const fieldInvalid = (meta: { isTouched: boolean; errors: unknown[] }) =>
  meta.isTouched && meta.errors.length > 0

// The email is read-only. The backend has the final word on the values, for example on a
// phone number, so its problems are shown on the fields as well.
export function ProfileForm({ user }: { user: User }) {
  const { t } = useTranslation()
  const update = useUpdateProfile()
  const timezones = useMemo(() => timezoneOptions(user.timezone), [user.timezone])
  const schema = useMemo(() => profileFormSchema(t, timezones), [t, timezones])

  const form = useForm({
    defaultValues: profileFormValues(user),
    validators: { onChange: schema },
    onSubmit: ({ value, formApi }) => {
      update.mutate(toUpdateRequest(value, profileFormValues(user)), {
        onSuccess: (saved) => {
          formApi.reset(profileFormValues(saved))
          toast.success(t('settings.profile.saved'))
        },
        onError: (error) => {
          const texts = { phoneNumber: t('settings.profile.errors.phoneInvalid') }
          if (!showFieldErrors(formApi, error, texts)) handleApiError(error)
        },
      })
    },
  })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <FieldGroup className="grid gap-5 sm:grid-cols-2">
        <form.Field name="fullName">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta)
            return (
              <Field data-invalid={invalid || undefined}>
                <FieldLabel htmlFor={field.name}>{t('settings.profile.fields.fullName')}</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  autoComplete="name"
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

        <Field>
          <FieldLabel htmlFor="profile-email">{t('settings.profile.fields.email')}</FieldLabel>
          <Input id="profile-email" value={user.email} readOnly disabled />
        </Field>

        <form.Field name="phoneNumber">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta)
            return (
              <Field data-invalid={invalid || undefined}>
                <FieldLabel htmlFor={field.name}>{t('settings.profile.fields.phone')}</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="tel"
                  autoComplete="tel"
                  placeholder={t('settings.profile.fields.phonePlaceholder')}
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

        <form.Field name="locale">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta)
            return (
              <Field data-invalid={invalid || undefined}>
                <FieldLabel htmlFor={field.name}>
                  {t('settings.profile.fields.language')}
                </FieldLabel>
                <Select
                  items={languageItems}
                  value={field.state.value}
                  onValueChange={(value) =>
                    field.handleChange(value as ProfileFormValues['locale'])
                  }
                >
                  <SelectTrigger
                    id={field.name}
                    className="w-full"
                    aria-invalid={invalid || undefined}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((language) => (
                      <SelectItem key={language.code} value={language.code} lang={language.code}>
                        {language.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="timezone">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta)
            return (
              <Field data-invalid={invalid || undefined} className="sm:col-span-2">
                <FieldLabel htmlFor={field.name}>{t('settings.profile.fields.timezone')}</FieldLabel>
                <TimezoneInput
                  id={field.name}
                  value={field.state.value}
                  timezones={timezones}
                  invalid={invalid}
                  onChange={field.handleChange}
                  onBlur={field.handleBlur}
                />
                {invalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : (
                  <FieldDescription>{t('settings.profile.fields.timezoneHint')}</FieldDescription>
                )}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="bio">
          {(field) => {
            const invalid = fieldInvalid(field.state.meta)
            return (
              <Field data-invalid={invalid || undefined} className="sm:col-span-2">
                <FieldLabel htmlFor={field.name}>{t('settings.profile.fields.bio')}</FieldLabel>
                <Textarea
                  id={field.name}
                  name={field.name}
                  rows={4}
                  placeholder={t('settings.profile.fields.bioPlaceholder')}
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

        <div className="flex justify-end sm:col-span-2">
          <form.Subscribe selector={(state) => [state.canSubmit, state.isDefaultValue] as const}>
            {([canSubmit, isDefaultValue]) => (
              <Button type="submit" disabled={!canSubmit || isDefaultValue || update.isPending}>
                {update.isPending && <Spinner data-icon="inline-start" />}
                {t('settings.profile.save')}
              </Button>
            )}
          </form.Subscribe>
        </div>
      </FieldGroup>
    </form>
  )
}
