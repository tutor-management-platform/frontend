import type { ComponentProps } from 'react'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { motion } from 'framer-motion'
import { BookOpen, EyeIcon, EyeOffIcon, GraduationCap } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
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

const ROLE_OPTIONS = [
  { value: 'TUTOR', label: 'Tutor', description: 'Teach and manage students', icon: GraduationCap },
  { value: 'STUDENT', label: 'Student', description: 'Book and learn from tutors', icon: BookOpen },
] as const

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 260, damping: 20, delay: 0.1 },
  },
}

const fieldVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { type: 'spring' as const, stiffness: 300, damping: 24, delay: 0.15 + i * 0.06 },
  }),
}

function RoleCard({ value, label, description, icon: Icon }: (typeof ROLE_OPTIONS)[number]) {
  return (
    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={{ type: 'spring', stiffness: 400, damping: 17 }}>
      <FieldLabel
        htmlFor={`role-${value}`}
        className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors has-[[data-slot=radio-group-item][data-checked]]:border-primary has-[[data-slot=radio-group-item][data-checked]]:bg-primary/5"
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
    </motion.div>
  )
}

export function RegisterForm({ className, ...props }: ComponentProps<'div'>) {
  const register = useRegister()
  const [showPassword, setShowPassword] = useState(false)

  const form = useForm({
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '', role: '' },
    validators: { onMount: registerFormSchema, onChange: registerFormSchema },
    onSubmit: async ({ value }) => {
      try {
        await register.mutateAsync({
          fullName: value.fullName,
          email: value.email,
          password: value.password,
          role: value.role,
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
      <motion.div variants={cardVariants} initial="hidden" animate="visible">
        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Create your account</CardTitle>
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
                <motion.div custom={0} variants={fieldVariants} initial="hidden" animate="visible">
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

                <motion.div custom={1} variants={fieldVariants} initial="hidden" animate="visible">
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

                <motion.div custom={2} variants={fieldVariants} initial="hidden" animate="visible">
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

                <motion.div custom={3} variants={fieldVariants} initial="hidden" animate="visible">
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

                <motion.div custom={4} variants={fieldVariants} initial="hidden" animate="visible">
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

                <motion.div custom={5} variants={fieldVariants} initial="hidden" animate="visible">
                  <Field>
                    <form.Subscribe selector={(state) => state.canSubmit}>
                      {(canSubmit) => (
                        <motion.div
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                        >
                          <Button
                            type="submit"
                            className="w-full"
                            disabled={!canSubmit || register.isPending}
                          >
                            {register.isPending && <Spinner data-icon="inline-start" />}
                            Create account
                          </Button>
                        </motion.div>
                      )}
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
