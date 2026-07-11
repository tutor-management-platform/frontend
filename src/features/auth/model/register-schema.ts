import { z } from 'zod'
import { zRegisterRequest } from '@/shared/api'

export const USER_ROLES = ['TUTOR', 'STUDENT'] as const

// Derived from the generated register schema (#5). The wire schema marks fields
// optional and role as a plain string; the form tightens each and adds a
// confirm-password field enforced to match.
export const registerFormSchema = zRegisterRequest
  .extend({
    fullName: z.string().min(1, 'Full name is required').max(150),
    email: z.string().min(1, 'Email is required').email('Enter a valid email'),
    password: z.string().min(8, 'At least 8 characters').max(128),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    role: z.enum(USER_ROLES),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type RegisterFormValues = z.infer<typeof registerFormSchema>
