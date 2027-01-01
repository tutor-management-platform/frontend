import type { LessonMoment } from '@/entities/lesson'
import { lessonMoment } from '@/entities/lesson'
import { cn } from '@/shared/lib/utils'
import type { HourRange, Segment } from '../lib'

const TONE: Record<LessonMoment, string> = {
  past: 'bg-chart-1/30',
  now: 'bg-chart-1',
  ahead: 'bg-chart-1',
  cancelled: 'hidden',
}

interface HourTrackProps {
  segments: readonly Segment[]
  hours: HourRange
  now: Date
  /** Minutes into the day; only for the day that is going on. */
  nowMinutes?: number
  /** Written above the current time. */
  nowLabel?: string
  className?: string
}

// The lessons are always written out next to it, so it is hidden from readers.
export function HourTrack({
  segments,
  hours,
  now,
  nowMinutes = -1,
  nowLabel,
  className,
}: HourTrackProps) {
  const start = hours.from * 60
  const span = (hours.to - hours.from) * 60
  const at = (minutes: number) => ((minutes - start) / span) * 100

  return (
    <div aria-hidden className={cn('relative h-2.5 rounded-[3px]', className)}>
      {segments.map(({ lesson, startMin, endMin }) => (
        <span
          key={lesson.id}
          className={cn('absolute inset-y-0 rounded-[inherit]', TONE[lessonMoment(lesson, now)])}
          style={{
            left: `${at(startMin)}%`,
            // Two pixels short, so lessons that run back to back stay apart.
            width: `calc(${at(endMin) - at(startMin)}% - 2px)`,
          }}
        />
      ))}
      {nowMinutes >= start && nowMinutes <= start + span && (
        <>
          <span
            className="bg-foreground outline-card absolute -inset-y-1.5 w-0.5 -translate-x-1/2 rounded-full outline-2"
            style={{ left: `${at(nowMinutes)}%` }}
          />
          {nowLabel && (
            <span
              className="bg-foreground text-background absolute bottom-full mb-2.5 -translate-x-1/2 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums"
              // Kept off the ends, where the card would cut it.
              style={{ left: `clamp(2rem, ${at(nowMinutes)}%, 100% - 2rem)` }}
            >
              {nowLabel}
            </span>
          )}
        </>
      )}
    </div>
  )
}

interface HourLabelsProps {
  hours: HourRange
  locale: string
  className?: string
}

/** The scale under a track; the wider it is, the more hours are written. */
export function HourLabels({ hours, locale, className }: HourLabelsProps) {
  const format = new Intl.DateTimeFormat(locale, { hour: 'numeric' })
  const count = hours.to - hours.from

  return (
    <div
      aria-hidden
      className={cn(
        'text-muted-foreground @container relative h-4 text-xs tabular-nums',
        className,
      )}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={cn(
            'absolute whitespace-nowrap',
            index > 0 && '-translate-x-1/2',
            index % 6 !== 0 && 'hidden',
            index % 3 === 0 ? '@2xs:block' : '@2xs:hidden',
            index % (count > 16 ? 3 : 2) === 0 ? '@lg:block' : '@lg:hidden',
          )}
          style={{ left: `${(index / count) * 100}%` }}
        >
          {format.format(new Date(2026, 0, 1, hours.from + index))}
        </span>
      ))}
    </div>
  )
}
