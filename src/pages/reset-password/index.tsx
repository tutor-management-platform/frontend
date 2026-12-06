import { useTranslation } from 'react-i18next'
import { ResetPasswordForm } from '@/features/auth'
import { AuthLayout } from '@/widgets/auth-layout'

export function ResetPasswordPage({ token }: { token: string }) {
  const { t } = useTranslation()
  return (
    <AuthLayout
      brandPosition="right"
      quote={t('auth.passwordReset.quote')}
      subtitle={t('auth.passwordReset.subtitle')}
    >
      <ResetPasswordForm className="w-full max-w-sm" token={token} />
    </AuthLayout>
  )
}
