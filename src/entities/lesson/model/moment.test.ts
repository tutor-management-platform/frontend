import type { LessonStatus } from './types'
import { currentOrNextLesson, isJoinTime, lessonMoment } from './moment'

const lesson = (scheduledStart: string, status: LessonStatus = 'SCHEDULED') => ({
  scheduledStart,
  durationMinutes: 60,
  status,
})

const five = lesson('2026-09-01T17:00:00Z')

describe('lessonMoment', () => {
  it.each([
    ['2026-09-01T16:59:59Z', 'ahead'],
    ['2026-09-01T17:00:00Z', 'now'],
    ['2026-09-01T17:59:59Z', 'now'],
    ['2026-09-01T18:00:00Z', 'past'],
  ])('at %s the lesson from 17:00 to 18:00 is %s', (now, moment) => {
    expect(lessonMoment(five, new Date(now))).toBe(moment)
  })

  it('takes the word of the status before the clock', () => {
    const now = new Date('2026-09-01T17:30:00Z')

    expect(lessonMoment({ ...five, status: 'CANCELLED' }, now)).toBe('cancelled')
    expect(lessonMoment({ ...five, status: 'COMPLETED' }, now)).toBe('past')
  })
})

describe('isJoinTime', () => {
  it.each([
    ['2026-09-01T16:44:00Z', false],
    ['2026-09-01T16:45:00Z', true],
    ['2026-09-01T17:59:00Z', true],
    ['2026-09-01T18:00:00Z', false],
  ])('at %s joining the lesson at 17:00 is %s', (now, expected) => {
    expect(isJoinTime(five, new Date(now))).toBe(expected)
  })

  it('never offers the call of a cancelled lesson', () => {
    const cancelled = { ...five, status: 'CANCELLED' as const }

    expect(isJoinTime(cancelled, new Date('2026-09-01T17:30:00Z'))).toBe(false)
  })
})

describe('currentOrNextLesson', () => {
  const now = new Date('2026-09-01T17:30:00Z')

  it('prefers the lesson going on to the one ahead, whatever their order', () => {
    expect(currentOrNextLesson([lesson('2026-09-01T18:00:00Z'), five], now)).toBe(five)
  })

  it('passes over lessons that are cancelled or held', () => {
    const next = lesson('2026-09-02T10:00:00Z')
    const lessons = [
      lesson('2026-09-01T18:00:00Z', 'CANCELLED'),
      lesson('2026-09-01T10:00:00Z', 'COMPLETED'),
      next,
    ]

    expect(currentOrNextLesson(lessons, now)).toBe(next)
  })

  it('finds nothing when nothing is ahead', () => {
    expect(currentOrNextLesson([lesson('2026-09-01T10:00:00Z')], now)).toBeUndefined()
  })
})
