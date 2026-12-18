import { z } from 'zod'
import type { TFunction } from 'i18next'
import { zPasswordResetConfirmRequest, zPasswordResetRequest } from '@/shared/api'

// Factories, not constants: the messages reach the user as they are, so they
// are built with the active language's `t`.
export function forgotPasswordFormSchema(t: TFunction) {
  return zPasswordResetRequest.extend({
    email: z.string().min(1, t('auth.errors.emailRequired')).email(t('auth.errors.emailInvalid')),
  })
}

export type ForgotPasswordFormValues = z.infer<ReturnType<typeof forgotPasswordFormSchema>>

// The token comes from the link, not the form; the form adds a confirmation field.
export function resetPasswordFormSchema(t: TFunction) {
  return zPasswordResetConfirmRequest
    .omit({ token: true })
    .extend({
      newPassword: z
        .string()
        .min(8, t('auth.errors.passwordMin'))
        .max(128, t('auth.errors.passwordMax')),
      confirmPassword: z.string().min(1, t('auth.errors.confirmRequired')),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t('auth.errors.passwordsMismatch'),
      path: ['confirmPassword'],
    })
}

export type ResetPasswordFormValues = z.infer<ReturnType<typeof resetPasswordFormSchema>>
