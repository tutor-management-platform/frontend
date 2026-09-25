import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'

import type { HomeworkStatus } from '@/entities/homework'
import { useEntranceVariants } from '@/shared/lib'
import { HomeworksPanel } from '@/widgets/homeworks'

interface HomeworksPageProps {
  page: number
  status?: HomeworkStatus
}

export function HomeworksPage({ page, status }: HomeworksPageProps) {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()
  const navigate = useNavigate()

  const go = (next: { page?: number; status?: HomeworkStatus }) => {
    void navigate({
      to: '/homeworks',
      search: { page: next.page ?? page, status: 'status' in next ? next.status : status },
    })
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6"
    >
      <motion.div variants={item}>
        <h1 className="text-xl font-medium tracking-tight">{t('homeworks.header.title')}</h1>
      </motion.div>

      <motion.div variants={item}>
        <HomeworksPanel
          page={page}
          status={status}
          onPageChange={(nextPage) => go({ page: nextPage })}
          onStatusChange={(nextStatus) => go({ page: 0, status: nextStatus })}
        />
      </motion.div>
    </motion.div>
  )
}
