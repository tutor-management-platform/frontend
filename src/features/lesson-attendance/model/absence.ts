import type { Lesson } from '@/entities/lesson'

// A student marked absent ahead of the lesson warned the tutor and owes
// nothing; one marked once it started is a no-show who still pays. Both stay
// editable.
export function absenceDefaults(lesson: Lesson, now: number = Date.now()) {
  const started = Date.parse(lesson.scheduledStart) <= now
  return { notified: !started, chargeable: started }
}
