import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, RefreshCwIcon, RepeatIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { lessonsQueryOptions } from '@/entities/lesson'
import type { Lesson } from '@/entities/lesson'
import { useSession } from '@/entities/user'
import { useAllWorkspaces } from '@/entities/workspace'
import { LessonParticipants } from '@/features/lesson-attendance'
import { DeleteLessonDialog } from '@/features/lesson-delete'
import { LessonDetailsSheet } from '@/features/lesson-details'
import { EditLessonDialog } from '@/features/lesson-edit'
import { LessonStatusActions } from '@/features/lesson-status'
import { ScheduleFilters } from '@/features/schedule-filter'
import type { CalendarView } from '@/shared/lib'
import { DataSwap, dataState, useEntranceVariants, wallClockToInstant } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { Button, Skeleton, ToggleGroup, ToggleGroupItem, buttonVariants } from '@/shared/ui'
import { useCalendarState, dayKeys } from '../model/use-calendar-state'
import { draftOf } from '../model/draft'
import type { LessonDraft } from '../model/draft'
import { DayView } from './day-view'
import { MonthView } from './month-view'
import { QuickLesson } from './quick-lesson'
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
  const { data: workspaces } = useAllWorkspaces()
  const workspaceNames = useMemo(
    () => new Map((workspaces ?? []).map((workspace) => [workspace.id, workspace.name])),
    [workspaces],
  )

  // One draft at a time: a new lesson, or an existing one being edited in place.
  const [draft, setDraft] = useState<LessonDraft | null>(null)
  const [seed, setSeed] = useState<LessonDraft | null>(null)
  const [draftKey, setDraftKey] = useState(0)
  const [formKey, setFormKey] = useState(0)
  const [quickOpen, setQuickOpen] = useState(false)
  const [draftEdit, setDraftEdit] = useState<Partial<LessonDraft> | null>(null)
  const [dragging, setDragging] = useState(false)
  const [seriesPending, setSeriesPending] = useState(false)
  const pointerRef = useRef({ x: 0, y: 0 })
  const draftRef = useRef(draft)
  useEffect(() => {
    draftRef.current = draft
  })
  const startDraft = (next: LessonDraft) => {
    setDraft(next)
    setSeed(next)
    setDraftEdit(null)
    setDraftKey((key) => key + 1)
    setFormKey((key) => key + 1)
  }
  const openQuick = (date: string, time = '12:00') => {
    startDraft({ date, time, durationMinutes: 60, title: '' })
    setQuickOpen(true)
  }
  // Open after the press that picked the lesson, or the popover would read its
  // click as a press outside and close at once.
  const openLesson = (lesson: Lesson) => {
    if (draftRef.current?.lessonId === lesson.id) return
    setTimeout(() => {
      startDraft(draftOf(lesson, state.timezone))
      setQuickOpen(true)
    })
  }
  // A draft pulled out of the grid gets its form once it is let go.
  const pickUp = (next: LessonDraft) => {
    setQuickOpen(false)
    startDraft(next)
  }
  const releaseDraft = () => {
    if (quickOpen) return
    setTimeout(() => {
      const placed = draftRef.current
      if (!placed) return
      setSeed(placed)
      setFormKey((key) => key + 1)
      setQuickOpen(true)
    })
  }
  const closeQuick = () => {
    setQuickOpen(false)
    setDraft(null)
  }
  // Gestures on the draft edit the open form; the draft follows at once.
  const editDraft = (edit: Partial<LessonDraft>) => {
    setDraft((current) => current && { ...current, ...edit })
    setDraftEdit(edit)
  }
  const syncDraft = useCallback((values: Omit<LessonDraft, 'lessonId'>) => {
    setDraft((current) => current && { ...current, ...values })
  }, [])
  const draftProps = {
    draft,
    draftKey,
    onSlotDrag: (date: string, time: string, durationMinutes: number) =>
      pickUp({ date, time, durationMinutes, title: '' }),
    onDraftStretch: (time: string, durationMinutes: number) =>
      setDraft((current) => current && { ...current, time, durationMinutes }),
    onDraftResize: (durationMinutes: number) => editDraft({ durationMinutes }),
    onDraftMove: (date: string, time: string) => editDraft({ date, time }),
    onLessonGrab: (lesson: Lesson) => pickUp(draftOf(lesson, state.timezone)),
    onDraftRelease: releaseDraft,
    onGestureChange: setDragging,
  }
  // The popover hangs off the visible block of the current draft; the month
  // view has none, so it falls back to where the tutor clicked.
  const quickAnchor = useCallback(() => {
    const block = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-lesson-draft="${draftKey}"]`),
    ).find((element) => element.getClientRects().length > 0)
    if (block) return block
    const { x, y } = pointerRef.current
    return { getBoundingClientRect: () => DOMRect.fromRect({ x, y, width: 0, height: 0 }) }
  }, [draftKey])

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
      // Another draft would replace the form before it can show the taken dates.
      inert={seriesPending}
      onPointerDownCapture={(event) => {
        pointerRef.current = { x: event.clientX, y: event.clientY }
      }}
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
        <Link
          to="/schedule/series"
          className={cn(buttonVariants({ variant: 'outline' }), 'ml-auto')}
        >
          <RepeatIcon data-icon="inline-start" />
          {t('schedule.series.open')}
        </Link>
        <Button onClick={() => openQuick(state.dateKey)}>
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
                {lessons.length === 0 && !draft && (
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-3 text-center">
                    <CalendarDaysIcon aria-hidden className="size-5 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">{t('schedule.empty.title')}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="pointer-events-auto"
                      onClick={() => openQuick(state.dateKey)}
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
                    onSlotClick={openQuick}
                    onLessonOpen={openLesson}
                    {...draftProps}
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
                    onSlotClick={openQuick}
                    onLessonOpen={openLesson}
                    onDayOpen={state.openDay}
                    onShiftWeek={state.shift}
                    {...draftProps}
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
                    onSlotClick={openQuick}
                    onLessonOpen={state.setLessonId}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </DataSwap>
      </motion.div>

      {/* Base UI resolves the anchor once per mount, so each draft gets its own popover. */}
      <QuickLesson
        key={draftKey}
        open={quickOpen}
        onOpenChange={(open) => (open ? setQuickOpen(true) : closeQuick())}
        anchor={quickAnchor}
        timezone={state.timezone}
        seed={seed}
        formKey={formKey}
        edit={draftEdit}
        onDraftChange={syncDraft}
        hidden={dragging}
        seriesPending={seriesPending}
        onSeriesPending={setSeriesPending}
        onOpenDetails={(lessonId) => {
          closeQuick()
          state.setLessonId(lessonId)
        }}
      />

      <LessonDetailsSheet
        lessonId={state.lessonId}
        workspaceNames={workspaceNames}
        timezone={state.timezone}
        locale={state.locale}
        onClose={() => state.setLessonId(undefined)}
        statusActions={(lesson) => (
          <LessonStatusActions lesson={lesson} timezone={state.timezone} locale={state.locale} />
        )}
        sections={(lesson) => <LessonParticipants lesson={lesson} />}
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
