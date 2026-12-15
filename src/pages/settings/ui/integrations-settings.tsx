import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { type ConsentResult, useConsentResultToast } from '@/features/integration-access'
import { useEntranceVariants } from '@/shared/lib'
import { IntegrationsPanel } from '@/widgets/integrations'
import { SectionHeader } from './section-header'

interface IntegrationsSettingsPageProps {
  consentResult: ConsentResult
  onConsentResultReported: () => void
}

export function IntegrationsSettingsPage({
  consentResult,
  onConsentResultReported,
}: IntegrationsSettingsPageProps) {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()

  useConsentResultToast(consentResult, onConsentResultReported)

  return (
    <motion.section variants={container} initial="hidden" animate="visible" className="flex flex-col gap-6">
      <motion.div variants={item}>
        <SectionHeader
          title={t('settings.integrations.title')}
          description={t('settings.integrations.description')}
        />
      </motion.div>
      <motion.div variants={item}>
        <IntegrationsPanel />
      </motion.div>
    </motion.section>
  )
}
