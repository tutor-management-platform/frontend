import { useTranslation } from 'react-i18next'
import { ChooseRoleForm } from '@/features/auth'
import { AuthLayout } from '@/widgets/auth-layout'

export function ChooseRolePage() {
  const { t } = useTranslation()
  return (
    <AuthLayout
      brandPosition="left"
      quote={t('auth.chooseRole.quote')}
      subtitle={t('auth.chooseRole.subtitle')}
    >
      <ChooseRoleForm className="w-full max-w-md" />
    </AuthLayout>
  )
}
