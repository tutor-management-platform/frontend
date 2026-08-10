import type { ComponentProps } from 'react'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { BookOpen, EyeIcon, EyeOffIcon, GraduationCap } from 'lucide-react'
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
  RadioGroup,
  RadioGroupItem,
  Spinner,
} from '@/shared/ui'
import { registerFormSchema } from '../model/register-schema'
import { useRegister } from '../api/mutations'
import { asOAuthRole } from '../model/oauth'
import { GoogleAuthButton } from './google-auth-button'

const ROLE_OPTIONS = [
  { value: 'TUTOR', label: 'Tutor', description: 'Teach and manage students', icon: GraduationCap },
  { value: 'STUDENT', label: 'Student', description: 'Book and learn from tutors', icon: BookOpen },
] as const

function RoleCard({ value, label, description, icon: Icon }: (typeof ROLE_OPTIONS)[number]) {
  return (
    <FieldLabel
      htmlFor={`role-${value}`}
      className="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:border-primary/40 has-[[data-slot=radio-group-item][data-checked]]:border-primary has-[[data-slot=radio-group-item][data-checked]]:bg-primary/5"
    >
      <RadioGroupItem id={`role-${value}`} value={value} className="mt-0.5" />
      <div className="grid gap-1">
        <span className="flex items-center gap-2 font-medium">
          <Icon className="size-4" />
          {label}
        </span>
        <span className="text-sm text-muted-foreground">{description}</span>
      </div>
    </FieldLabel>
  )
}

export function RegisterForm({ className, ...props }: ComponentProps<'div'>) {
  const { t } = useTranslation()
  const register = useRegister()
  const [showPassword, setShowPassword] = useState(false)
  const { container, item } = useEntranceVariants()

  const form = useForm({
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '', role: '' },
    validators: { onMount: registerFormSchema, onChange: registerFormSchema },
    onSubmit: async ({ value }) => {
      // `role` starts out empty, so the form's value type is a plain string while
      // the API demands the Role union. Submit is gated on `canSubmit`, so this
      // re-parse always succeeds — it only narrows the type, without a cast.
      const parsed = registerFormSchema.safeParse(value)
      if (!parsed.success) return

      try {
        await register.mutateAsync({
          fullName: parsed.data.fullName,
          email: parsed.data.email,
          password: parsed.data.password,
          role: parsed.data.role,
        })
      } catch {
        // handled by mutation's onError
      }
    },
  })

  const fieldInvalid = (meta: { isTouched: boolean; errors: unknown[] }) =>
    meta.isTouched && meta.errors.length > 0

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <motion.div variants={container} initial="hidden" animate="visible">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl tracking-tight">Create your account</CardTitle>
            <CardDescription>Join Lumen and start in minutes</CardDescription>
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
                  <form.Field name="fullName">
                    {(field) => {
                      const invalid = fieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <FieldLabel htmlFor={field.name}>Full name</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="text"
                            autoComplete="name"
                            placeholder="John Doe"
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
                  <form.Field name="email">
                    {(field) => {
                      const invalid = fieldInvalid(field.state.meta)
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
                      const invalid = fieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <FieldLabel htmlFor={field.name}>Password</FieldLabel>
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
                  <form.Field name="confirmPassword">
                    {(field) => {
                      const invalid = fieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <FieldLabel htmlFor={field.name}>Confirm password</FieldLabel>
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
                  <form.Field name="role">
                    {(field) => {
                      const invalid = fieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <FieldLabel>I am a...</FieldLabel>
                          <RadioGroup
                            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                            value={field.state.value}
                            onValueChange={(value) => field.handleChange(String(value))}
                          >
                            {ROLE_OPTIONS.map((option) => (
                              <RoleCard key={option.value} {...option} />
                            ))}
                          </RadioGroup>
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
                          disabled={!canSubmit || register.isPending}
                        >
                          {register.isPending && <Spinner data-icon="inline-start" />}
                          Create account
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
                    {/* Role rides along to the OAuth start URL. The backend does not
                        read it yet — every Google sign-up becomes a TUTOR — see the
                        TODO on `googleAuthUrl`. */}
                    <form.Subscribe selector={(state) => state.values.role}>
                      {(role) => <GoogleAuthButton userRole={asOAuthRole(role)} />}
                    </form.Subscribe>
                    <FieldDescription className="text-center">
                      Already have an account? <Link to="/login">Sign in</Link>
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
