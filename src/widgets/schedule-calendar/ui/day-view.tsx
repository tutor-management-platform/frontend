import type { Lesson } from '@/entities/lesson'
import type { DraftProps } from './time-grid'
import { TimeGrid } from './time-grid'

interface DayViewProps extends DraftProps {
  dateKey: string
  lessons: Lesson[]
  timezone: string
  locale: string
  todayKey: string
  workspaceNames: ReadonlyMap<string, string>
  onSlotClick: (dateKey: string, time: string) => void
  onLessonOpen: (lesson: Lesson) => void
}

export function DayView({
  dateKey,
  lessons,
  timezone,
  locale,
  todayKey,
  workspaceNames,
  onSlotClick,
  onLessonOpen,
  ...draftProps
}: DayViewProps) {
  return (
    <TimeGrid
      days={[dateKey]}
      lessons={lessons}
      timezone={timezone}
      locale={locale}
      todayKey={todayKey}
      workspaceNames={workspaceNames}
      onSlotClick={onSlotClick}
      onLessonOpen={onLessonOpen}
      {...draftProps}
    />
  )
}
