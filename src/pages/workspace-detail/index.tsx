import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useEntranceVariants } from '@/shared/lib'
import { Badge } from '@/shared/ui'

// Temporary stub — replaced by the real workspace detail in #30.
export function WorkspaceDetailPage() {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 items-center justify-center p-6"
    >
      <motion.div variants={item} className="flex flex-col items-center gap-2 text-center">
        <Badge variant="secondary" className="rounded-full border-transparent bg-primary/10 text-primary">
          {t('workspace.welcome.coming')}
        </Badge>
        <p className="max-w-prose text-sm text-muted-foreground">{t('workspace.stub.description')}</p>
      </motion.div>
    </motion.div>
  )
}
