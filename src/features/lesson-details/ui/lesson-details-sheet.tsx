import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronRightIcon, ExternalLinkIcon, RefreshCwIcon, SearchXIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  CopyMeetingUrlButton,
  LessonStatusIcon,
  MeetingLabel,
  lessonEnd,
  useLesson,
} from '@/entities/lesson'
import type { LessonDetails, LessonStatus } from '@/entities/lesson'
import { seriesRuleText, useLessonSeries } from '@/entities/lesson-series'
import { isNotFoundError } from '@/shared/api'
import { formatDate, formatTime } from '@/shared/lib'
import {
  Badge,
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Skeleton,
} from '@/shared/ui'

interface LessonDetailsSheetProps {
  /** Open while set; the sheet closes by calling onClose. */
  lessonId?: string
  workspaceNames: ReadonlyMap<string, string>
  timezone: string
  locale: string
  onClose: () => void
  /**
   * Footer actions for the loaded lesson. The widget composes other features
   * (edit, delete) here, since features don't import each other.
   */
  actions?: (lesson: LessonDetails) => ReactNode
  /** Actions shown under the status, composed by the widget the same way. */
  statusActions?: (lesson: LessonDetails) => ReactNode
  /** Blocks shown under the fields, composed by the widget the same way. */
  sections?: (lesson: LessonDetails) => ReactNode
}

export function LessonDetailsSheet({
  lessonId,
  workspaceNames,
  timezone,
  locale,
  onClose,
  actions,
  statusActions,
  sections,
}: LessonDetailsSheetProps) {
  // Keeps the last lesson rendered while the sheet animates out.
  const [shownId, setShownId] = useState(lessonId)
  if (lessonId && lessonId !== shownId) setShownId(lessonId)

  return (
    <Sheet open={Boolean(lessonId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 motion-reduce:translate-none! sm:max-w-md">
        {shownId && (
          <LessonDetailsBody
            lessonId={shownId}
            workspaceNames={workspaceNames}
            timezone={timezone}
            locale={locale}
            onClose={onClose}
            actions={actions}
            statusActions={statusActions}
            sections={sections}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function LessonDetailsBody({
  lessonId,
  workspaceNames,
  timezone,
  locale,
  onClose,
  actions,
  statusActions,
  sections,
}: Omit<LessonDetailsSheetProps, 'lessonId'> & { lessonId: string }) {
  const { t } = useTranslation()
  const lessonQuery = useLesson(lessonId)

  if (lessonQuery.isPending) return <DetailsSkeleton />

  if (lessonQuery.isError) {
    const notFound = isNotFoundError(lessonQuery.error)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <SearchXIcon aria-hidden className="text-muted-foreground size-5" />
        <SheetTitle>
          {t(notFound ? 'schedule.details.notFound.title' : 'schedule.details.error.title')}
        </SheetTitle>
        <SheetDescription>
          {t(
            notFound
              ? 'schedule.details.notFound.description'
              : 'schedule.details.error.description',
          )}
        </SheetDescription>
        {notFound ? (
          <Button variant="outline" size="sm" onClick={onClose}>
            {t('schedule.details.notFound.back')}
          </Button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => void lessonQuery.refetch()}>
            <RefreshCwIcon data-icon="inline-start" />
            {t('schedule.error.retry')}
          </Button>
        )}
      </div>
    )
  }

  const lesson = lessonQuery.data
  return (
    <>
      <LessonDetailsView
        lesson={lesson}
        workspaceName={lesson.workspaceId ? workspaceNames.get(lesson.workspaceId) : undefined}
        timezone={timezone}
        locale={locale}
        statusActions={statusActions?.(lesson)}
        sections={sections?.(lesson)}
      />
      {actions && (
        <>
          <Separator />
          <SheetFooter className="flex-row justify-between">{actions(lesson)}</SheetFooter>
        </>
      )}
    </>
  )
}

function LessonDetailsView({
  lesson,
  workspaceName,
  timezone,
  locale,
  statusActions,
  sections,
}: {
  lesson: LessonDetails
  workspaceName?: string
  timezone: string
  locale: string
  statusActions?: ReactNode
  sections?: ReactNode
}) {
  const { t } = useTranslation()
  const day = formatDate(lesson.scheduledStart, timezone, locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const time = `${formatTime(lesson.scheduledStart, timezone, locale)}–${formatTime(lessonEnd(lesson), timezone, locale)}`
  const price =
    lesson.price !== undefined && lesson.currency
      ? new Intl.NumberFormat(locale, { style: 'currency', currency: lesson.currency }).format(
          lesson.price,
        )
      : undefined
  const missing = <span className="text-muted-foreground">{t('schedule.details.notSet')}</span>

  return (
    <>
      <SheetHeader className="gap-1 pr-12">
        <SheetTitle className="text-lg font-semibold tracking-tight break-words">
          {lesson.title ?? t('schedule.grid.noTitle')}
        </SheetTitle>
        <SheetDescription>
          {day} · <span className="tabular-nums">{time}</span>
        </SheetDescription>
      </SheetHeader>
      <Separator />
      <div className="flex flex-col gap-6 overflow-y-auto p-4">
        <dl className="flex flex-col gap-4">
          <DetailRow label={t('schedule.details.fields.workspace')}>
            {workspaceName ?? missing}
          </DetailRow>
          <DetailRow label={t('schedule.details.fields.time')}>
            <span className="tabular-nums">{time}</span>
            <span className="text-muted-foreground">
              {' · '}
              {t('schedule.create.fields.durationOption', { count: lesson.durationMinutes })}
            </span>
          </DetailRow>
          {lesson.seriesId && (
            <DetailRow label={t('schedule.series.field')}>
              <SeriesLink seriesId={lesson.seriesId} timezone={timezone} />
            </DetailRow>
          )}
          <DetailRow label={t('schedule.details.fields.status')}>
            <div className="flex flex-col items-start gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={lesson.status} chargeable={lesson.chargeable} />
                {lesson.status === 'CANCELLED' && (
                  <span className="text-muted-foreground">
                    {t(
                      lesson.chargeable
                        ? 'schedule.details.charge.paid'
                        : 'schedule.details.charge.free',
                    )}
                  </span>
                )}
              </div>
              {statusActions}
            </div>
          </DetailRow>
          <DetailRow label={t('schedule.details.fields.price')}>
            {price ? <span className="tabular-nums">{price}</span> : missing}
          </DetailRow>
          <DetailRow label={t('schedule.details.fields.meetingUrl')}>
            {lesson.meetingUrl ? (
              <div className="flex min-w-0 items-center gap-1">
                <a
                  href={lesson.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-visible:ring-ring inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2"
                >
                  <MeetingLabel icon url={lesson.meetingUrl} />
                  <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0" />
                </a>
                <CopyMeetingUrlButton url={lesson.meetingUrl} className="shrink-0" />
              </div>
            ) : (
              missing
            )}
          </DetailRow>
          <DetailRow label={t('schedule.details.fields.description')}>
            {lesson.description ? (
              <p className="break-words whitespace-pre-wrap">{lesson.description}</p>
            ) : (
              missing
            )}
          </DetailRow>
        </dl>
        {sections}
      </div>
    </>
  )
}

function SeriesLink({ seriesId, timezone }: { seriesId: string; timezone: string }) {
  const { t, i18n } = useTranslation()
  const seriesQuery = useLessonSeries(seriesId)
  if (seriesQuery.isPending) return <Skeleton className="h-5 w-56 max-w-full" />

  const series = seriesQuery.data
  return (
    <div className="flex flex-wrap items-center gap-x-2">
      <Link
        to="/schedule/series"
        search={{ series: seriesId }}
        className="focus-visible:ring-ring inline-flex max-w-full items-center gap-1 rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2"
      >
        {series ? seriesRuleText(t, series, i18n.language) : t('schedule.series.open')}
        <ChevronRightIcon aria-hidden className="size-3.5 shrink-0" />
      </Link>
      {series && series.timezone !== timezone && (
        <span className="text-muted-foreground">{series.timezone}</span>
      )}
    </div>
  )
}

function StatusBadge({ status, chargeable }: { status: LessonStatus; chargeable: boolean }) {
  const { t } = useTranslation()
  return (
    <Badge variant="outline">
      <LessonStatusIcon status={status} chargeable={chargeable} data-icon="inline-start" />
      {t(`schedule.details.status.${status}`)}
    </Badge>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  )
}

function DetailsSkeleton() {
  const { t } = useTranslation()
  return (
    <>
      <SheetHeader className="gap-2 pr-12">
        <SheetTitle className="sr-only">{t('schedule.details.loading')}</SheetTitle>
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </SheetHeader>
      <Separator />
      <div className="flex flex-col gap-4 p-4">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>
    </>
  )
}
