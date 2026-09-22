import { UUID, lessonSummaryResponse } from '@/test/fixtures'
import { toLesson } from './mapper'
import { lessonEnd } from './types'

describe('toLesson', () => {
  it('turns API nulls into optional domain fields', () => {
    const mapped = toLesson(lessonSummaryResponse())

    expect(mapped.workspaceId).toBeUndefined()
    expect(mapped.title).toBeUndefined()
  })

  it('keeps the nullable fields that carry a value', () => {
    const mapped = toLesson(
      lessonSummaryResponse({ workspaceId: UUID.workspace, title: 'Algebra' }),
    )

    expect(mapped.workspaceId).toBe(UUID.workspace)
    expect(mapped.title).toBe('Algebra')
  })

  it('keeps the UTC instant and duration untouched', () => {
    const mapped = toLesson(lessonSummaryResponse())

    expect(mapped.scheduledStart).toBe('2026-09-01T17:00:00Z')
    expect(mapped.durationMinutes).toBe(60)
    expect(mapped.status).toBe('SCHEDULED')
  })
})

describe('lessonEnd', () => {
  it('adds the duration to the start instant', () => {
    const lesson = toLesson(lessonSummaryResponse({ durationMinutes: 90 }))

    expect(lessonEnd(lesson).toISOString()).toBe('2026-09-01T18:30:00.000Z')
  })
})
