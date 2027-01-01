import { localDateKey, minutesIntoDay } from '@/shared/lib'
import type { Lesson, LessonTime } from './types'
import { lessonEnd } from './types'

const DAY_MINUTES = 24 * 60

/** The part of a lesson that falls on one local day, placed among its neighbours. */
export interface LessonSegment<T extends LessonTime = Lesson> {
  lesson: T
  startMin: number
  endMin: number
  col: number
  cols: number
}

// One lesson can produce segments in two adjacent local days (23:30 + 60min).
export function segmentsForDay<T extends LessonTime>(
  lessons: readonly T[],
  dayKey: string,
  timezone: string,
): LessonSegment<T>[] {
  const segments: LessonSegment<T>[] = []
  for (const lesson of lessons) {
    const end = lessonEnd(lesson)
    const startsHere = localDateKey(lesson.scheduledStart, timezone) === dayKey
    // end is exclusive: a lesson ending exactly at midnight belongs to the
    // previous day only.
    const lastInstant = new Date(end.getTime() - 1)
    const endsHere = localDateKey(lastInstant, timezone) === dayKey
    if (!startsHere && !endsHere) continue
    segments.push({
      lesson,
      startMin: startsHere ? minutesIntoDay(lesson.scheduledStart, timezone) : 0,
      endMin: endsHere ? minutesIntoDay(lastInstant, timezone) + 1 : DAY_MINUTES,
      col: 0,
      cols: 1,
    })
  }
  return layoutColumns(segments)
}

// Greedy interval-graph coloring: overlapping lessons split the width, a
// lesson takes the first free column inside its overlap cluster.
function layoutColumns<T extends LessonTime>(segments: LessonSegment<T>[]): LessonSegment<T>[] {
  const sorted = [...segments].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin)
  const done: LessonSegment<T>[] = []
  let cluster: LessonSegment<T>[] = []
  let clusterEnd = -1

  const flush = () => {
    const cols = Math.max(...cluster.map((segment) => segment.col)) + 1
    for (const segment of cluster) segment.cols = cols
    done.push(...cluster)
    cluster = []
  }

  for (const segment of sorted) {
    if (cluster.length > 0 && segment.startMin >= clusterEnd) flush()
    const used = new Set(
      cluster.filter((other) => other.endMin > segment.startMin).map((other) => other.col),
    )
    let col = 0
    while (used.has(col)) col += 1
    segment.col = col
    cluster.push(segment)
    clusterEnd = Math.max(clusterEnd, segment.endMin)
  }
  if (cluster.length > 0) flush()
  return done
}
