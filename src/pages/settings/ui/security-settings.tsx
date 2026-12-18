import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/entities/user'
import { ProviderMark } from '@/entities/integration'
import { DeactivateAccount } from '@/features/account-deactivate'
import { useLogout } from '@/features/auth'
import { ChangePasswordForm } from '@/features/password-change'
import { useEntranceVariants } from '@/shared/lib'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui'
import { SectionHeader } from './section-header'

// A Google-only account has no password to change, so the password card
// says how it signs in instead of offering a form that cannot succeed.
export function SecuritySettingsPage() {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()
  const { data: user } = useSession()
  const logout = useLogout()

  if (!user) return null

  return (
    <motion.section variants={container} initial="hidden" animate="visible" className="flex flex-col gap-6">
      <motion.div variants={item}>
        <SectionHeader
          title={t('settings.security.title')}
          description={t('settings.security.description')}
        />
      </motion.div>

      <motion.div variants={item}>
        <Card className="rounded-2xl [--card-spacing:--spacing(6)]">
          {user.hasPassword ? (
            <>
              <CardHeader>
                <CardTitle>{t('settings.security.password.title')}</CardTitle>
                <CardDescription>{t('settings.security.password.description')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ChangePasswordForm />
              </CardContent>
            </>
          ) : (
            <CardHeader className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                <ProviderMark provider="GOOGLE" className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <CardTitle>{t('settings.security.google.title')}</CardTitle>
                <CardDescription>{t('settings.security.google.description')}</CardDescription>
              </div>
            </CardHeader>
          )}
        </Card>
      </motion.div>

      <motion.div variants={item}>
        <Card className="rounded-2xl ring-destructive/25 [--card-spacing:--spacing(6)]">
          <CardHeader>
            <CardTitle className="text-destructive">{t('settings.security.danger.title')}</CardTitle>
          </CardHeader>
          <CardContent>
            <DeactivateAccount onDeactivated={() => logout.mutate()} />
          </CardContent>
        </Card>
      </motion.div>
    </motion.section>
  )
}
