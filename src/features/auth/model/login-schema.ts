import { z } from 'zod'
import { zLoginRequest } from '@/shared/api'

// Derived from the generated login schema (#5). The wire schema marks fields
// optional; the form tightens them to required + validates email format.
export const loginFormSchema = zLoginRequest.extend({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

export type LoginFormValues = z.infer<typeof loginFormSchema>
