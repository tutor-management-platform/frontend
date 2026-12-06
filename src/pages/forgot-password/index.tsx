import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ForgotPasswordForm } from '@/features/auth'
import { AuthLayout } from '@/widgets/auth-layout'

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { email } = useSearch({ from: '/forgot-password' })
  return (
    <AuthLayout
      brandPosition="right"
      quote={t('auth.passwordReset.quote')}
      subtitle={t('auth.passwordReset.subtitle')}
    >
      <ForgotPasswordForm className="w-full max-w-sm" email={email} />
    </AuthLayout>
  )
}
