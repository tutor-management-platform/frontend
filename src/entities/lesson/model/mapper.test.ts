import { lessonResponse } from '@/test/fixtures'
import { toLesson } from './mapper'
import { lessonEnd } from './types'

describe('toLesson', () => {
  it('parses the decimal price string into a number', () => {
    const mapped = toLesson(lessonResponse({ price: '150.00', currency: 'PLN' }))

    expect(mapped.price).toBe(150)
    expect(mapped.currency).toBe('PLN')
  })

  it('turns API nulls into optional domain fields', () => {
    const mapped = toLesson(lessonResponse())

    expect(mapped.workspaceId).toBeUndefined()
    expect(mapped.title).toBeUndefined()
    expect(mapped.description).toBeUndefined()
    expect(mapped.meetingUrl).toBeUndefined()
    expect(mapped.price).toBeUndefined()
    expect(mapped.currency).toBeUndefined()
  })

  it('keeps the UTC instant and duration untouched', () => {
    const mapped = toLesson(lessonResponse())

    expect(mapped.scheduledStart).toBe('2026-09-01T17:00:00Z')
    expect(mapped.durationMinutes).toBe(60)
    expect(mapped.status).toBe('SCHEDULED')
  })
})

describe('lessonEnd', () => {
  it('adds the duration to the start instant', () => {
    const lesson = toLesson(lessonResponse({ durationMinutes: 90 }))

    expect(lessonEnd(lesson).toISOString()).toBe('2026-09-01T18:30:00.000Z')
  })
})
