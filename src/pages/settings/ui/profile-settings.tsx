import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/entities/user'
import { AvatarPicker } from '@/features/avatar-change'
import { ProfileForm } from '@/features/profile-edit'
import { useEntranceVariants } from '@/shared/lib'
import { Card, CardContent, Separator } from '@/shared/ui'
import { SectionHeader } from './section-header'

export function ProfileSettingsPage() {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()
  const { data: user } = useSession()

  if (!user) return null

  return (
    <motion.section variants={container} initial="hidden" animate="visible" className="flex flex-col gap-6">
      <motion.div variants={item}>
        <SectionHeader
          title={t('settings.profile.title')}
          description={t('settings.profile.description')}
        />
      </motion.div>
      <motion.div variants={item}>
        <Card className="rounded-2xl [--card-spacing:--spacing(6)]">
          <CardContent className="flex flex-col gap-6">
            <AvatarPicker user={user} />
            <Separator />
            <ProfileForm user={user} />
          </CardContent>
        </Card>
      </motion.div>
    </motion.section>
  )
}
