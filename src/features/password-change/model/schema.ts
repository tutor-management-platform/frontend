import { z } from 'zod'
import type { TFunction } from 'i18next'
import { zChangePasswordRequest } from '@/shared/api'

// Factory, not a constant: the messages reach the user as they are, so they
// are built with the active language's `t`.
export function changePasswordFormSchema(t: TFunction) {
  return zChangePasswordRequest
    .extend({
      currentPassword: z.string().min(1, t('settings.security.password.errors.currentRequired')),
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
