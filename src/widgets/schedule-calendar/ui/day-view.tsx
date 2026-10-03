import type { Lesson } from '@/entities/lesson'
import { TimeGrid } from './time-grid'

interface DayViewProps {
  dateKey: string
  lessons: Lesson[]
  timezone: string
  locale: string
  todayKey: string
  workspaceNames: ReadonlyMap<string, string>
  onSlotClick: (dateKey: string, time: string) => void
  onLessonOpen: (lessonId: string) => void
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
    />
  )
}
