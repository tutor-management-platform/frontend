import type { ComponentProps } from 'react'
import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { cn } from '@/shared/lib/utils'
import { useEntranceVariants } from '@/shared/lib'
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
  Spinner,
} from '@/shared/ui'
import { forgotPasswordFormSchema } from '../model/password-reset-schema'
import { useRequestPasswordReset } from '../api/mutations'

type ForgotPasswordFormProps = ComponentProps<'div'> & { email?: string }

export function ForgotPasswordForm({ email = '', className, ...props }: ForgotPasswordFormProps) {
  const { t } = useTranslation()
  const request = useRequestPasswordReset()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { container, item } = useEntranceVariants()
  const schema = useMemo(() => forgotPasswordFormSchema(t), [t])

  const form = useForm({
    defaultValues: { email },
    validators: { onMount: schema, onChange: schema },
    onSubmit: ({ value }) => {
      request.mutate(value, { onSuccess: () => setSentTo(value.email) })
    },
  })

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <motion.div
        key={sentTo === null ? 'request' : 'sent'}
        variants={container}
        initial="hidden"
        animate="visible"
      >
        <Card>
          {sentTo === null ? (
            <>
              <CardHeader className="text-center">
                <CardTitle className="text-2xl tracking-tight">
                  {t('auth.passwordReset.request.title')}
                </CardTitle>
                <CardDescription>{t('auth.passwordReset.request.description')}</CardDescription>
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
                      <form.Field name="email">
                        {(field) => {
                          const invalid =
                            field.state.meta.isTouched && field.state.meta.errors.length > 0
                          return (
                            <Field data-invalid={invalid || undefined}>
                              <FieldLabel htmlFor={field.name}>
                                {t('auth.passwordReset.request.email')}
                              </FieldLabel>
                              <Input
                                id={field.name}
                                name={field.name}
                                type="email"
                                autoComplete="email"
                                placeholder="m@example.com"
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
                              disabled={!canSubmit || request.isPending}
                            >
                              {request.isPending && <Spinner data-icon="inline-start" />}
                              {t('auth.passwordReset.request.submit')}
                            </Button>
                          )}
                        </form.Subscribe>
                        <FieldDescription className="text-center">
                          {t('auth.passwordReset.request.remembered')}{' '}
                          <Link to="/login">{t('auth.passwordReset.backToLogin')}</Link>
                        </FieldDescription>
                      </Field>
                    </motion.div>
                  </FieldGroup>
                </form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="text-center">
                <CardTitle className="text-2xl tracking-tight">
                  {t('auth.passwordReset.request.sent.title')}
                </CardTitle>
                <CardDescription>
                  {t('auth.passwordReset.request.sent.description', { email: sentTo })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.div variants={item}>
                  <Field>
                    <Link
                      to="/login"
                      className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
                    >
                      {t('auth.passwordReset.backToLogin')}
                    </Link>
                    <Button variant="ghost" className="w-full" onClick={() => setSentTo(null)}>
                      {t('auth.passwordReset.request.sent.again')}
                    </Button>
                  </Field>
                </motion.div>
              </CardContent>
            </>
          )}
        </Card>
      </motion.div>
    </div>
  )
}
