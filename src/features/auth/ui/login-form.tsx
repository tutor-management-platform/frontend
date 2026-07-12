import type { ComponentProps } from 'react'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { motion } from 'framer-motion'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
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
  Spinner,
} from '@/shared/ui'
import { loginFormSchema } from '../model/login-schema'
import { useLogin } from '../api/mutations'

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
    transition: { type: 'spring' as const, stiffness: 300, damping: 24, delay: 0.2 + i * 0.08 },
  }),
}

export function LoginForm({ className, ...props }: ComponentProps<'div'>) {
  const login = useLogin()
  const [showPassword, setShowPassword] = useState(false)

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
      <motion.div variants={cardVariants} initial="hidden" animate="visible">
        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Welcome back</CardTitle>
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
                <motion.div custom={0} variants={fieldVariants} initial="hidden" animate="visible">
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

                <motion.div custom={1} variants={fieldVariants} initial="hidden" animate="visible">
                  <form.Field name="password">
                    {(field) => {
                      const invalid =
                        field.state.meta.isTouched && field.state.meta.errors.length > 0
                      return (
                        <Field data-invalid={invalid || undefined}>
                          <FieldLabel htmlFor={field.name}>Password</FieldLabel>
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

                <motion.div custom={2} variants={fieldVariants} initial="hidden" animate="visible">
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
                            disabled={!canSubmit || login.isPending}
                          >
                            {login.isPending && <Spinner data-icon="inline-start" />}
                            Login
                          </Button>
                        </motion.div>
                      )}
                    </form.Subscribe>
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
