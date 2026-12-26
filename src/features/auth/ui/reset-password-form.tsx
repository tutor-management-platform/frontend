import type { ComponentProps } from 'react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { toast } from 'sonner'
import { handleApiError, isBadRequestError } from '@/shared/api'
import { cn } from '@/shared/lib/utils'
import { showFieldErrors, useEntranceVariants } from '@/shared/lib'
import {
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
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
import { resetPasswordFormSchema } from '../model/password-reset-schema'
import { useResetPassword } from '../api/mutations'

type ResetPasswordFormProps = ComponentProps<'div'> & { token: string }

export function ResetPasswordForm({ token, className, ...props }: ResetPasswordFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const reset = useResetPassword()
  const [linkRejected, setLinkRejected] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { container, item } = useEntranceVariants()
  const schema = useMemo(() => resetPasswordFormSchema(t), [t])

  const form = useForm({
    defaultValues: { newPassword: '', confirmPassword: '' },
    validators: { onMount: schema, onChange: schema },
    onSubmit: ({ value, formApi }) => {
      reset.mutate(
        { token, newPassword: value.newPassword },
        {
          onSuccess: () => {
            toast.success(t('auth.passwordReset.confirm.done'))
            void navigate({ to: '/login', replace: true })
          },
          onError: (error) => {
            if (isBadRequestError(error)) setLinkRejected(true)
            else if (!showFieldErrors(formApi, error)) handleApiError(error)
          },
        },
      )
    },
  })

  const fieldInvalid = (meta: { isTouched: boolean; errors: unknown[] }) =>
    meta.isTouched && meta.errors.length > 0

  if (linkRejected) {
    return (
      <div className={cn('flex flex-col gap-6', className)} {...props}>
        <motion.div variants={container} initial="hidden" animate="visible">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl tracking-tight">
                {t('auth.passwordReset.confirm.invalid.title')}
              </CardTitle>
              <CardDescription>{t('auth.passwordReset.confirm.invalid.description')}</CardDescription>
            </CardHeader>
            <CardContent>
              <motion.div variants={item}>
                <Field>
                  <Link to="/forgot-password" className={cn(buttonVariants(), 'w-full')}>
                    {t('auth.passwordReset.confirm.invalid.requestNew')}
                  </Link>
                  <FieldDescription className="text-center">
                    <Link to="/login">{t('auth.passwordReset.backToLogin')}</Link>
                  </FieldDescription>
                </Field>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <motion.div variants={container} initial="hidden" animate="visible">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl tracking-tight">
              {t('auth.passwordReset.confirm.title')}
            </CardTitle>
            <CardDescription>{t('auth.passwordReset.confirm.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                event.stopPropagation()
                void form.handleSubmit()
              }}
            >
              <FieldGroup>
                <motion.div variants={item}>
                  <form.Field name="newPassword">
                    {(field) => {
                      const invalid = fieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <FieldLabel htmlFor={field.name}>
                            {t('auth.passwordReset.confirm.password')}
                          </FieldLabel>
                          <InputGroup>
                            <InputGroupInput
                              id={field.name}
                              name={field.name}
                              type={showPassword ? 'text' : 'password'}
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
                                  showPassword
                                    ? 'auth.passwordReset.confirm.hidePassword'
                                    : 'auth.passwordReset.confirm.showPassword',
                                )}
                                aria-pressed={showPassword}
                                onClick={() => setShowPassword((value) => !value)}
                              >
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                              </InputGroupButton>
                            </InputGroupAddon>
                          </InputGroup>
                          {invalid && <FieldError errors={field.state.meta.errors} />}
                        </Field>
                      )
                    }}
                  </form.Field>
                </motion.div>

                <motion.div variants={item}>
                  <form.Field name="confirmPassword">
                    {(field) => {
                      const invalid = fieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <FieldLabel htmlFor={field.name}>
                            {t('auth.passwordReset.confirm.confirmPassword')}
                          </FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            type={showPassword ? 'text' : 'password'}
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
                </motion.div>

                <motion.div variants={item}>
                  <Field>
                    <form.Subscribe selector={(state) => state.canSubmit}>
                      {(canSubmit) => (
                        <Button
                          type="submit"
                          className="w-full"
                          disabled={!canSubmit || reset.isPending}
                        >
                          {reset.isPending && <Spinner data-icon="inline-start" />}
                          {t('auth.passwordReset.confirm.submit')}
                        </Button>
                      )}
                    </form.Subscribe>
                    <FieldDescription className="text-center">
                      <Link to="/login">{t('auth.passwordReset.backToLogin')}</Link>
                    </FieldDescription>
                  </Field>
                </motion.div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
