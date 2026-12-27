import type { LessonDetails } from '@/entities/lesson'
import { UUID } from '@/test/fixtures'
import { lessonChanges, lessonFormValues } from './changes'

const TIMEZONE = 'Europe/Warsaw'

const lesson: LessonDetails = {
  id: UUID.lesson,
  workspaceId: UUID.workspace,
  isSeriesException: false,
  title: 'Past simple',
  description: 'Bring the workbook',
  meetingUrl: 'https://meet.example.com/abc',
  scheduledStart: '2026-09-01T17:00:00Z',
  durationMinutes: 60,
  status: 'SCHEDULED',
  chargeable: false,
  price: 150,
  currency: 'PLN',
}

const initial = lessonFormValues(lesson, TIMEZONE)

describe('lessonFormValues', () => {
  it('seeds the form with the lesson on the wall clock of the timezone', () => {
    expect(initial).toEqual({
      date: '2026-09-01',
      time: '19:00',
      durationMinutes: 60,
      workspaceId: UUID.workspace,
      title: 'Past simple',
      description: 'Bring the workbook',
      meetingUrl: 'https://meet.example.com/abc',
      price: '150',
      currency: 'PLN',
    })
  })

  it('leaves the unset fields empty', () => {
    const bare = lessonFormValues(
      { ...lesson, workspaceId: undefined, title: undefined, price: undefined, currency: undefined },
      TIMEZONE,
    )

    expect(bare.workspaceId).toBe('')
    expect(bare.title).toBe('')
    expect(bare.price).toBe('')
    expect(bare.currency).toBe('EUR')
  })
})

describe('lessonChanges', () => {
  it('sends nothing when nothing changed', () => {
    expect(lessonChanges(initial, { ...initial }, TIMEZONE)).toEqual({})
  })

  it('sends only the changed field', () => {
    expect(lessonChanges(initial, { ...initial, title: 'Past perfect' }, TIMEZONE)).toEqual({
      title: 'Past perfect',
    })
  })

  it('ignores whitespace-only edits', () => {
    expect(lessonChanges(initial, { ...initial, title: ' Past simple ' }, TIMEZONE)).toEqual({})
  })

  it('clears an emptied optional field with null', () => {
    const value = { ...initial, title: '', description: '  ', meetingUrl: '', workspaceId: '' }

    expect(lessonChanges(initial, value, TIMEZONE)).toEqual({
      title: null,
      description: null,
      meetingUrl: null,
      workspaceId: null,
    })
  })

  it('sends a moved start as a UTC instant', () => {
    expect(lessonChanges(initial, { ...initial, time: '20:30' }, TIMEZONE)).toEqual({
      scheduledStart: '2026-09-01T18:30:00.000Z',
    })
  })

  it('sends a changed duration', () => {
    expect(lessonChanges(initial, { ...initial, durationMinutes: 90 }, TIMEZONE)).toEqual({
      durationMinutes: 90,
    })
  })

  it('sends price and currency together when the currency changes', () => {
    expect(lessonChanges(initial, { ...initial, currency: 'EUR' }, TIMEZONE)).toEqual({
      price: '150',
      currency: 'EUR',
    })
  })

  it('clears the price and its currency together', () => {
    expect(lessonChanges(initial, { ...initial, price: '' }, TIMEZONE)).toEqual({
      price: null,
      currency: null,
    })
  })

  it('ignores a currency change while there is no price', () => {
    const free = lessonFormValues({ ...lesson, price: undefined, currency: undefined }, TIMEZONE)

    expect(lessonChanges(free, { ...free, currency: 'PLN' }, TIMEZONE)).toEqual({})
  })
})
