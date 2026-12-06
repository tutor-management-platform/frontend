import type { ComponentProps } from 'react'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { useEntranceVariants } from '@/shared/lib'
import {
  Button,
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
  FieldSeparator,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Spinner,
} from '@/shared/ui'
import { loginFormSchema } from '../model/login-schema'
import { useLogin } from '../api/mutations'
import { GoogleAuthButton } from './google-auth-button'

export function LoginForm({ className, ...props }: ComponentProps<'div'>) {
  const { t } = useTranslation()
  const login = useLogin()
  const [showPassword, setShowPassword] = useState(false)
  const { container, item } = useEntranceVariants()

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onMount: loginFormSchema, onChange: loginFormSchema },
    onSubmit: async ({ value }) => {
      try {
        await login.mutateAsync(value)
      } catch {
        // handled by mutation's onError
      }
    },
  })

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <motion.div variants={container} initial="hidden" animate="visible">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl tracking-tight">Welcome back</CardTitle>
            <CardDescription>Sign in to your Lumen account</CardDescription>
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
                          <FieldLabel htmlFor={field.name}>Email</FieldLabel>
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
                  <form.Field name="password">
                    {(field) => {
                      const invalid =
                        field.state.meta.isTouched && field.state.meta.errors.length > 0
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <div className="flex items-center">
                            <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                            <form.Subscribe selector={(state) => state.values.email}>
                              {(email) => (
                                <Link
                                  to="/forgot-password"
                                  search={email ? { email } : {}}
                                  className="ml-auto text-sm underline-offset-4 hover:underline"
                                >
                                  {t('auth.passwordReset.forgotLink')}
                                </Link>
                              )}
                            </form.Subscribe>
                          </div>
                          <InputGroup>
                            <InputGroupInput
                              id={field.name}
                              name={field.name}
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="current-password"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              aria-invalid={invalid || undefined}
                            />
                            <InputGroupAddon align="inline-end">
                              <InputGroupButton
                                type="button"
                                size="icon-xs"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                  <Field>
                    <form.Subscribe selector={(state) => state.canSubmit}>
                      {(canSubmit) => (
                        <Button
                          type="submit"
                          className="w-full"
                          disabled={!canSubmit || login.isPending}
                        >
                          {login.isPending && <Spinner data-icon="inline-start" />}
                          Login
                        </Button>
                      )}
                    </form.Subscribe>
                  </Field>
                </motion.div>

                <motion.div variants={item}>
                  <FieldSeparator>{t('auth.google.divider')}</FieldSeparator>
                </motion.div>

                <motion.div variants={item}>
                  <Field>
                    <GoogleAuthButton />
                    <FieldDescription className="text-center">
                      Don&apos;t have an account? <Link to="/register">Sign up</Link>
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
