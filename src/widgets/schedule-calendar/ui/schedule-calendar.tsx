import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { lessonsQueryOptions } from '@/entities/lesson'
import { useSession } from '@/entities/user'
import { useWorkspaces } from '@/entities/workspace'
import { CreateLessonDialog } from '@/features/lesson-create'
import { DeleteLessonDialog } from '@/features/lesson-delete'
import { LessonDetailsSheet } from '@/features/lesson-details'
import { EditLessonDialog } from '@/features/lesson-edit'
import { ScheduleFilters } from '@/features/schedule-filter'
import type { CalendarView } from '@/shared/lib'
import { DataSwap, dataState, useEntranceVariants, wallClockToInstant } from '@/shared/lib'
import { Button, Skeleton, ToggleGroup, ToggleGroupItem } from '@/shared/ui'
import { useCalendarState, dayKeys } from '../model/use-calendar-state'
import { DayView } from './day-view'
import { MonthView } from './month-view'
import { WeekView } from './week-view'

const VIEWS: readonly CalendarView[] = ['day', 'week', 'month']

export function ScheduleCalendar() {
  const { t } = useTranslation()
  const state = useCalendarState()
  const queryClient = useQueryClient()
  const reducedMotion = useReducedMotion() ?? false
  const { container, item } = useEntranceVariants()

  // Don't fetch until the profile timezone is known — a request computed in
  // the device zone would be thrown away (and could show a wrong-day flash).
  const session = useSession()
  const lessonsQuery = useQuery({
    ...lessonsQueryOptions({
      from: state.range.from,
      to: state.range.to,
      workspaceId: state.workspaceId,
    }),
    enabled: !session.isPending,
  })
  const { data: workspaces } = useWorkspaces()
  const workspaceNames = useMemo(
    () => new Map((workspaces ?? []).map((workspace) => [workspace.id, workspace.name])),
    [workspaces],
  )

  const [slot, setSlot] = useState<{ date: string; time?: string } | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const openDialog = (date: string, time?: string) => {
    setSlot({ date, time })
    setDialogOpen(true)
  }

  const title = useMemo(() => {
    const anchor = state.anchor
    const { timezone, locale } = state
    if (state.view === 'month') {
      return new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric',
        timeZone: timezone,
      }).format(anchor)
    }
    if (state.view === 'week') {
      const days = dayKeys(state.range, 7, timezone)
      const first = wallClockToInstant(days[0], '12:00', timezone) ?? anchor
      const last = wallClockToInstant(days[6], '12:00', timezone) ?? anchor
      return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: timezone,
      }).formatRange(first, last)
    }
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: timezone,
    }).format(anchor)
  }, [state])

  const prefetchNeighbor = (direction: 1 | -1) => {
    const peek = state.peekRange(direction)
    void queryClient.prefetchQuery(
      lessonsQueryOptions({ from: peek.from, to: peek.to, workspaceId: state.workspaceId }),
    )
  }

  const monthKey = state.dateKey.slice(0, 7)
  const lessons = lessonsQuery.data ?? []

  return (
    <motion.section
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex h-full min-h-0 flex-col gap-3 md:gap-4"
      aria-label={t('workspace.sidebar.nav.schedule')}
    >
      <motion.div
        variants={item}
        className="flex flex-wrap items-center gap-2"
      >
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('schedule.header.previous')}
            onMouseEnter={() => prefetchNeighbor(-1)}
            onFocus={() => prefetchNeighbor(-1)}
            onClick={() => state.shift(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('schedule.header.next')}
            onMouseEnter={() => prefetchNeighbor(1)}
            onFocus={() => prefetchNeighbor(1)}
            onClick={() => state.shift(1)}
          >
            <ChevronRightIcon />
          </Button>
          <Button variant="outline" size="sm" onClick={state.goToday}>
            {t('schedule.header.today')}
          </Button>
        </div>
        <h1 className="order-last w-full truncate text-lg font-semibold tracking-tight sm:order-none sm:w-auto sm:min-w-0 sm:flex-1">
          {title}
        </h1>
        <ToggleGroup
          aria-label={t('schedule.filters.workspace')}
          value={[state.view]}
          onValueChange={(groupValue) => {
            const next = groupValue.at(0) as CalendarView | undefined
            if (next) state.setView(next)
          }}
        >
          {VIEWS.map((view) => (
            <ToggleGroupItem key={view} value={view} variant="outline" size="sm">
              {t(`schedule.view.${view}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </motion.div>

      <motion.div variants={item} className="flex flex-wrap items-center gap-2">
        <ScheduleFilters
          workspaceId={state.workspaceId}
          onWorkspaceChange={state.setWorkspaceId}
        />
        <Button className="ml-auto" onClick={() => openDialog(state.dateKey)}>
          <PlusIcon data-icon="inline-start" />
          {t('schedule.create.trigger')}
        </Button>
      </motion.div>

      <motion.div
        variants={item}
        className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border bg-card shadow-xs"
      >
        <DataSwap state={dataState(lessonsQuery.status)} className="h-full">
          {lessonsQuery.isPending ? (
            <GridSkeleton />
          ) : lessonsQuery.isError ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <p className="text-sm text-muted-foreground">{t('schedule.error.title')}</p>
              <Button variant="outline" size="sm" onClick={() => void lessonsQuery.refetch()}>
                <RefreshCwIcon data-icon="inline-start" />
                {t('schedule.error.retry')}
              </Button>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${state.view}:${state.range.from}`}
                className="h-full"
                initial={{ opacity: 0, x: reducedMotion ? 0 : state.direction * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reducedMotion ? 0 : state.direction * -16 }}
                transition={{ type: 'spring', visualDuration: 0.25, bounce: 0 }}
              >
                {lessons.length === 0 && (
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-3 text-center">
                    <CalendarDaysIcon aria-hidden className="size-5 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">{t('schedule.empty.title')}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="pointer-events-auto"
                      onClick={() => openDialog(state.dateKey)}
                    >
                      {t('schedule.empty.cta')}
                    </Button>
                  </div>
                )}
                {state.view === 'day' && (
                  <DayView
                    dateKey={state.dateKey}
                    lessons={lessons}
                    timezone={state.timezone}
                    locale={state.locale}
                    todayKey={state.todayKey}
                    workspaceNames={workspaceNames}
                    onSlotClick={openDialog}
                    onLessonOpen={state.setLessonId}
                  />
                )}
                {state.view === 'week' && (
                  <WeekView
                    range={state.range}
                    lessons={lessons}
                    timezone={state.timezone}
                    locale={state.locale}
                    todayKey={state.todayKey}
                    workspaceNames={workspaceNames}
                    onSlotClick={openDialog}
                    onLessonOpen={state.setLessonId}
                    onDayOpen={state.openDay}
                    onShiftWeek={state.shift}
                  />
                )}
                {state.view === 'month' && (
                  <MonthView
                    range={state.range}
                    monthKey={monthKey}
                    lessons={lessons}
                    timezone={state.timezone}
                    locale={state.locale}
                    todayKey={state.todayKey}
                    workspaceNames={workspaceNames}
                    onDayOpen={state.openDay}
                    onSlotClick={openDialog}
                    onLessonOpen={state.setLessonId}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </DataSwap>
      </motion.div>

      <CreateLessonDialog
        key={slot ? `${slot.date}T${slot.time ?? ''}` : 'closed'}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        timezone={state.timezone}
        initialDate={slot?.date}
        initialTime={slot?.time}
      />

      <LessonDetailsSheet
        lessonId={state.lessonId}
        workspaceNames={workspaceNames}
        timezone={state.timezone}
        locale={state.locale}
        onClose={() => state.setLessonId(undefined)}
        actions={(lesson) => (
          <>
            <DeleteLessonDialog
              lesson={lesson}
              timezone={state.timezone}
              locale={state.locale}
              onDeleted={() => state.setLessonId(undefined)}
            />
            <EditLessonDialog lesson={lesson} timezone={state.timezone} />
          </>
        )}
      />
    </motion.section>
  )
}

function GridSkeleton() {
  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex gap-3">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="h-6 flex-1" />
        ))}
      </div>
      {Array.from({ length: 5 }, (_, row) => (
        <div key={row} className="flex flex-1 gap-3">
          {Array.from({ length: 7 }, (_, col) => (
            <Skeleton key={col} className="h-full flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}
