import { Link } from '@tanstack/react-router'
import { VideoIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DashboardLesson } from '@/entities/dashboard'
import { isJoinTime, lessonEnd, lessonMoment, useLessonAttendance } from '@/entities/lesson'
import { formatDate, formatTime, localDateKey } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { buttonVariants } from '@/shared/ui'
import { daysBetween, MINUTE, relativeDay, titleLinkClass, useDuration } from '../lib'
import { Faces } from './faces'

interface NearestLessonProps {
  lesson: DashboardLesson
  now: Date
  timezone: string
  locale: string
}

/** The lesson to be ready for, set large: what, when, with whom and where to join. */
export function NearestLesson({ lesson, now, timezone, locale }: NearestLessonProps) {
  const { t } = useTranslation()
  const duration = useDuration()

  const live = lessonMoment(lesson, now) === 'now'
  const start = new Date(lesson.scheduledStart)
  const end = lessonEnd(lesson)
  const dateKey = localDateKey(start, timezone)
  const daysAhead = daysBetween(localDateKey(now, timezone), dateKey)

  let when: string
  if (live || daysAhead === 0) {
    const minutes = Math.ceil(((live ? end : start).getTime() - now.getTime()) / MINUTE)
    when = t(live ? 'overview.lesson.left' : 'overview.lesson.in', { duration: duration(minutes) })
  } else if (daysAhead === 1) {
    when = relativeDay(1, locale)
  } else {
    when = formatDate(start, timezone, locale, { weekday: 'long', day: 'numeric', month: 'long' })
  }

  return (
    <section className="flex min-w-0 flex-col gap-2">
      <p className="flex flex-wrap items-center gap-x-2">
        {live && <span aria-hidden className="bg-primary size-2 rounded-full" />}
        <span className="font-medium">
          {t(live ? 'overview.lesson.now' : 'overview.lesson.next')}
        </span>
        <span className="text-muted-foreground tabular-nums">{when}</span>
      </p>
      <h2 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
        <Link
          to="/schedule"
          search={{ view: 'day', date: dateKey, lesson: lesson.id }}
          className={titleLinkClass}
        >
          {lesson.title ?? t('schedule.grid.noTitle')}
        </Link>
      </h2>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <span className="tabular-nums">
          {`${formatTime(start, timezone, locale)}–${formatTime(end, timezone, locale)}`}
        </span>
        {lesson.workspaceId && (
          <Link
            to="/workspaces/$workspaceId"
            params={{ workspaceId: lesson.workspaceId }}
            className={cn(titleLinkClass, 'text-muted-foreground')}
          >
            {lesson.workspaceName}
          </Link>
        )}
      </p>
      {lesson.description && (
        <p className="text-muted-foreground line-clamp-2 max-w-prose text-pretty">
          {lesson.description}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3 empty:hidden">
        {lesson.meetingUrl && isJoinTime(lesson, now) && (
          <a
            href={lesson.meetingUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ className: 'max-md:h-11' })}
          >
            <VideoIcon data-icon="inline-start" />
            {t('overview.lesson.join')}
          </a>
        )}
        {lesson.workspaceId && <Participants lessonId={lesson.id} live={live} locale={locale} />}
      </div>
    </section>
  )
}

interface ParticipantsProps {
  lessonId: string
  live: boolean
  locale: string
}

// Everyone in the workspace; once the lesson goes on, without those marked absent.
function Participants({ lessonId, live, locale }: ParticipantsProps) {
  const { data = [] } = useLessonAttendance(lessonId)
  const people = live ? data.filter(({ status }) => status !== 'ABSENT') : data
  if (people.length === 0) return null

  return (
    <div className="flex min-w-0 items-center gap-3">
      <Faces people={people} locale={locale} />
      <span aria-hidden className="text-muted-foreground line-clamp-2 min-w-0">
        {new Intl.ListFormat(locale).format(people.map(({ fullName }) => fullName))}
      </span>
    </div>
  )
}
