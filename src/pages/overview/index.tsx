import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useDashboard } from '@/entities/dashboard'
import { studentsQueryOptions } from '@/entities/student'
import { useTimezone, useUserLocale } from '@/entities/user'
import { workspacesQueryOptions } from '@/entities/workspace'
import { DataSwap, useEntranceVariants } from '@/shared/lib'
import { Button } from '@/shared/ui'
import { useNow } from './lib'
import { Dashboard, DashboardSkeleton } from './ui/dashboard'
import { FirstRun } from './ui/first-run'

export function OverviewPage() {
  const { t } = useTranslation()
  const { item } = useEntranceVariants()
  const now = useNow()
  const timezone = useTimezone()
  const locale = useUserLocale()
  const { data, isError, refetch } = useDashboard()

  // Only an empty dashboard can belong to a new account, so only then is it
  // worth asking what the tutor has set up already.
  const isEmpty =
    data !== undefined && data.lessons.length + data.homeworks.length + data.debts.length === 0
  const workspaces = useQuery({ ...workspacesQueryOptions(0), enabled: isEmpty })
  const students = useQuery({ ...studentsQueryOptions(), enabled: isEmpty })
  const hasWorkspace = (workspaces.data?.totalPages ?? 0) > 0
  const hasStudent = (students.data?.totalElements ?? 0) > 0

  let state: 'pending' | 'error' | 'start' | 'success' = 'success'
  // A failed refresh keeps the answer that is already on the screen.
  if (!data) state = isError ? 'error' : 'pending'
  else if (isEmpty && (workspaces.isPending || students.isPending)) state = 'pending'
  else if (isEmpty && workspaces.data && students.data && !(hasWorkspace && hasStudent)) {
    state = 'start'
  }

  return (
    <div className="relative flex flex-1 flex-col">
      <DataSwap
        state={state}
        reveal="items"
        className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6"
      >
        {state === 'pending' && (
          <motion.div variants={item}>
            <DashboardSkeleton />
          </motion.div>
        )}
        {state === 'error' && (
          <motion.div
            variants={item}
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
          >
            <p className="text-muted-foreground text-sm">{t('finances.loadError')}</p>
            <Button variant="outline" onClick={() => void refetch()}>
              <RefreshCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          </motion.div>
        )}
        {state === 'start' && (
          <FirstRun hasWorkspace={hasWorkspace} hasStudent={hasStudent} timezone={timezone} />
        )}
        {state === 'success' && data && (
          <Dashboard data={data} now={now} timezone={timezone} locale={locale} />
        )}
      </DataSwap>
    </div>
  )
}
