import { toLesson } from '@/entities/lesson'
import { lessonSummaryResponse } from '@/test/fixtures'
import { absenceDefaults } from './absence'

const lesson = toLesson(lessonSummaryResponse({ scheduledStart: '2026-09-01T17:00:00Z' }))

describe('absenceDefaults', () => {
  it('treats a student marked ahead of the lesson as warned and free', () => {
    expect(absenceDefaults(lesson, Date.parse('2026-09-01T16:59:00Z'))).toEqual({
      notified: true,
      chargeable: false,
    })
  })

  it('treats a student marked once the lesson started as a no-show who pays', () => {
    expect(absenceDefaults(lesson, Date.parse('2026-09-01T17:00:00Z'))).toEqual({
      notified: false,
      chargeable: true,
    })
  })
})
