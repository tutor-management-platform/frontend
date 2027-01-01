import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeftIcon, RefreshCwIcon, RepeatIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { seriesRuleText, useLessonSeriesList } from '@/entities/lesson-series'
import type { LessonSeries } from '@/entities/lesson-series'
import { useTimezone } from '@/entities/user'
import { useAllWorkspaces } from '@/entities/workspace'
import { DeleteLessonSeriesDialog } from '@/features/lesson-series-delete'
import { EditLessonSeriesDialog } from '@/features/lesson-series-edit'
import { DataSwap, dataState, formatDate, formatTime, useEntranceVariants } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  Card,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Skeleton,
  buttonVariants,
} from '@/shared/ui'

// The width of the card decides, not of the screen: the sidebar takes its share.
const ROW =
  'grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 px-4 py-4 md:px-6 @3xl:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,4fr)_4rem] @3xl:items-center'

function ListSkeleton() {
  return (
    <Card className="py-0">
      <div className="@container flex flex-col divide-y">
        {Array.from({ length: 3 }).map((_, row) => (
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <div key={`skeleton-${row}`} className={ROW}>
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="col-span-2 h-4 w-64 max-w-full @3xl:col-span-1" />
            <Skeleton className="col-span-2 h-4 w-48 max-w-full @3xl:col-span-1" />
          </div>
        ))}
      </div>
    </Card>
  )
}

function SeriesRow({
  series,
  workspaceName,
  highlighted,
}: {
  series: LessonSeries
  workspaceName?: string
  highlighted: boolean
}) {
  const { t, i18n } = useTranslation()
  const timezone = useTimezone()
  const reducedMotion = useReducedMotion() ?? false
  const rowRef = useRef<HTMLLIElement>(null)
  const [tinted, setTinted] = useState(highlighted)
  const name = series.title ?? workspaceName ?? t('schedule.series.untitled')
  const finished = series.remainingLessons === 0

  useEffect(() => {
    if (!highlighted) return
    rowRef.current?.scrollIntoView({
      block: 'center',
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
    const timer = setTimeout(() => setTinted(false), 1600)
    return () => clearTimeout(timer)
  }, [highlighted, reducedMotion])

  return (
    <li
      ref={rowRef}
      className={cn(ROW, 'transition-colors duration-700', tinted && 'bg-primary/10')}
    >
      <div className="flex min-w-0 flex-col justify-center gap-0.5">
        <span className="line-clamp-2 font-medium wrap-anywhere" title={name}>
          {name}
        </span>
        {series.title && workspaceName && (
          <span className="text-muted-foreground truncate text-xs" title={workspaceName}>
            {workspaceName}
          </span>
        )}
      </div>

      <div className="col-span-2 flex min-w-0 flex-col gap-0.5 @3xl:col-span-1">
        <p className="first-letter:uppercase">{seriesRuleText(t, series, i18n.language)}</p>
        {series.timezone !== timezone && (
          <span className="text-muted-foreground text-xs">{series.timezone}</span>
        )}
      </div>

      <div className="col-span-2 flex min-w-0 flex-col gap-x-4 gap-y-0.5 @sm:flex-row @sm:flex-wrap @sm:items-baseline @3xl:col-span-1 @3xl:flex-col">
        {series.nextLessonStart && (
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-muted-foreground text-xs">{t('schedule.series.next')}</span>
            <span className="tabular-nums">
              {formatDate(series.nextLessonStart, series.timezone, i18n.language, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
              {', '}
              {formatTime(series.nextLessonStart, series.timezone, i18n.language)}
            </span>
          </span>
        )}
        <span className="text-muted-foreground text-xs">
          {finished
            ? t('schedule.series.started', { count: series.startedLessons })
            : t('schedule.series.remaining', { count: series.remainingLessons })}
        </span>
      </div>

      <div className="col-start-2 row-start-1 flex items-center justify-end self-start max-md:-my-2 max-md:-mr-3 @3xl:col-start-4 @3xl:self-center">
        {!finished && <EditLessonSeriesDialog series={series} name={name} />}
        <DeleteLessonSeriesDialog series={series} name={name} />
      </div>
    </li>
  )
}

export function LessonSeriesPage({ seriesId }: { seriesId?: string }) {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()
  const list = useLessonSeriesList()
  const workspaces = useAllWorkspaces()

  // A series without a title goes by its workspace, so the names come together.
  // A failed refresh keeps the rows, and with them a form that is open.
  const all = workspaces.isPending ? undefined : list.data
  const status = all ? 'success' : list.isError ? 'error' : 'pending'
  const active = (all ?? [])
    .filter((series) => series.remainingLessons > 0)
    .sort((a, b) => (a.nextLessonStart ?? '').localeCompare(b.nextLessonStart ?? ''))
  const finished = (all ?? [])
    .filter((series) => series.remainingLessons === 0)
    .sort((a, b) => b.endDate.localeCompare(a.endDate))

  const rows = (group: LessonSeries[]) => (
    <Card className="py-0">
      <ul className="@container flex flex-col divide-y">
        {group.map((series) => (
          <SeriesRow
            key={series.id}
            series={series}
            workspaceName={workspaces.data?.find(({ id }) => id === series.workspaceId)?.name}
            highlighted={series.id === seriesId}
          />
        ))}
      </ul>
    </Card>
  )

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6"
    >
      <motion.div variants={item} className="flex flex-col items-start gap-2">
        <Link
          to="/schedule"
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'max-md:h-11')}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          {t('schedule.series.back')}
        </Link>
        <h1 className="text-xl font-medium tracking-tight">{t('schedule.series.title')}</h1>
      </motion.div>

      <DataSwap
        state={dataState(status, all?.length === 0)}
        reveal="items"
        className="flex flex-1 flex-col gap-6"
      >
        {status === 'pending' && (
          <motion.div variants={item}>
            <ListSkeleton />
          </motion.div>
        )}

        {status === 'error' && (
          <motion.div
            variants={item}
            role="alert"
            className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
          >
            <p className="text-muted-foreground text-sm">{t('schedule.series.error.title')}</p>
            <Button variant="outline" className="max-md:h-11" onClick={() => void list.refetch()}>
              <RefreshCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          </motion.div>
        )}

        {all?.length === 0 && (
          <motion.div variants={item} className="flex flex-1">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <RepeatIcon />
                </EmptyMedia>
                <EmptyTitle>{t('schedule.series.empty.title')}</EmptyTitle>
                <EmptyDescription>{t('schedule.series.empty.description')}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Link
                  to="/schedule"
                  className={cn(buttonVariants({ variant: 'outline' }), 'max-md:h-11')}
                >
                  {t('schedule.series.empty.cta')}
                </Link>
              </EmptyContent>
            </Empty>
          </motion.div>
        )}

        {active.length > 0 && <motion.div variants={item}>{rows(active)}</motion.div>}

        {finished.length > 0 && (
          <motion.section variants={item} className="flex flex-col gap-3">
            <h2 className="text-base font-medium">{t('schedule.series.finished')}</h2>
            {rows(finished)}
          </motion.section>
        )}
      </DataSwap>
    </motion.div>
  )
}
