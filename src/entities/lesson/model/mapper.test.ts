import {
  UUID,
  lessonParticipantResponse,
  lessonResponse,
  lessonSummaryResponse,
} from '@/test/fixtures'
import { toLesson, toLessonDetails, toLessonParticipant } from './mapper'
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

  it('keeps the outcome the calendar shows', () => {
    const mapped = toLesson(lessonSummaryResponse({ status: 'CANCELLED', chargeable: true }))

    expect(mapped.status).toBe('CANCELLED')
    expect(mapped.chargeable).toBe(true)
  })
})

describe('lessonEnd', () => {
  it('adds the duration to the start instant', () => {
    const lesson = toLesson(lessonSummaryResponse({ durationMinutes: 90 }))

    expect(lessonEnd(lesson).toISOString()).toBe('2026-09-01T18:30:00.000Z')
  })
})

describe('toLessonDetails', () => {
  it('turns API nulls into optional domain fields', () => {
    const mapped = toLessonDetails(lessonResponse())

    expect(mapped.description).toBeUndefined()
    expect(mapped.meetingUrl).toBeUndefined()
    expect(mapped.price).toBeUndefined()
    expect(mapped.currency).toBeUndefined()
  })

  it('parses the decimal price and keeps the detail fields', () => {
    const mapped = toLessonDetails(
      lessonResponse({
        description: 'Irregular verbs',
        meetingUrl: 'https://meet.example.com/abc',
        price: '25.50',
        currency: 'EUR',
      }),
    )

    expect(mapped.description).toBe('Irregular verbs')
    expect(mapped.meetingUrl).toBe('https://meet.example.com/abc')
    expect(mapped.price).toBe(25.5)
    expect(mapped.currency).toBe('EUR')
  })
})

describe('toLessonParticipant', () => {
  it('turns a missing photo into an optional field', () => {
    expect(toLessonParticipant(lessonParticipantResponse()).photoUrl).toBeUndefined()
  })

  it('keeps the absence flags', () => {
    const mapped = toLessonParticipant(
      lessonParticipantResponse({ status: 'ABSENT', chargeable: false, notified: true }),
    )

    expect(mapped).toMatchObject({
      tutorStudentId: UUID.rosterEntry,
      fullName: 'John Doe',
      status: 'ABSENT',
      chargeable: false,
      notified: true,
    })
  })
})
