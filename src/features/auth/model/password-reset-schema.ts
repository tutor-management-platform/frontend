import { z } from 'zod'
import { zPasswordResetConfirmRequest, zPasswordResetRequest } from '@/shared/api'

export const forgotPasswordFormSchema = zPasswordResetRequest.extend({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
})

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>

// The token comes from the link, not the form; the form adds a confirmation field.
export const resetPasswordFormSchema = zPasswordResetConfirmRequest
  .omit({ token: true })
  .extend({
    newPassword: z.string().min(8, 'At least 8 characters').max(128),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>
