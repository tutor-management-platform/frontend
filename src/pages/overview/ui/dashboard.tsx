import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import type { Dashboard as DashboardData } from '@/entities/dashboard'
import { currentOrNextLesson, isJoinTime, lessonEnd } from '@/entities/lesson'
import { formatTime, localDateKey, useEntranceVariants } from '@/shared/lib'
import { Skeleton } from '@/shared/ui'
import { AddLessonButton } from './add-lesson-button'
import { DayCard } from './day-card'
import { HomeworkCard } from './homework-card'
import { MoneyCard } from './money-card'
import { WeekCard } from './week-card'

interface DashboardProps {
  data: DashboardData
  now: Date
  timezone: string
  locale: string
}

export function Dashboard({ data, now, timezone, locale }: DashboardProps) {
  const { t } = useTranslation()
  const { item } = useEntranceVariants()
  const { lessons, homeworks, debts, month } = data

  const lesson = currentOrNextLesson(lessons, now)
  // Once there is a call to be in, joining it is the one thing this screen is for.
  const joining = Boolean(lesson?.meetingUrl && isJoinTime(lesson, now))

  const today = localDateKey(now, timezone)
  const held = lessons.filter(
    ({ scheduledStart, status }) =>
      status !== 'CANCELLED' && localDateKey(scheduledStart, timezone) === today,
  )
  const lastEnd = new Date(Math.max(...held.map((entry) => lessonEnd(entry).getTime())))

  let summary = t('overview.free')
  if (held.length > 0) {
    summary =
      lastEnd > now
        ? t('overview.todayUntil', {
            count: held.length,
            end: formatTime(lastEnd, timezone, locale),
          })
        : t('overview.today', { count: held.length })
  }

  return (
    <>
      <motion.div variants={item} className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{summary}</h1>
        <AddLessonButton timezone={timezone} variant={joining ? 'outline' : 'default'} />
      </motion.div>

      <motion.div variants={item}>
        <DayCard lessons={lessons} lesson={lesson} now={now} timezone={timezone} locale={locale} />
      </motion.div>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <motion.div variants={item} className="min-w-0">
          <WeekCard lessons={lessons} now={now} timezone={timezone} locale={locale} />
        </motion.div>
        <motion.div variants={item} className="min-w-0">
          <MoneyCard debts={debts} month={month} now={now} timezone={timezone} locale={locale} />
        </motion.div>
      </div>

      <motion.div variants={item}>
        <HomeworkCard homeworks={homeworks} today={today} timezone={timezone} locale={locale} />
      </motion.div>
    </>
  )
}

export function DashboardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4 md:gap-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-72 rounded-xl" />
      <div className="grid gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  )
}
