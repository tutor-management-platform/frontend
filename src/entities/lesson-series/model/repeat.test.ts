import { i18n } from '@/app/i18n'
import { defaultRepeat, repeatError, repeatWeekdays } from './repeat'
import type { RepeatValues } from './repeat'

const WEDNESDAY = '2026-09-02'

function error(overrides: Partial<RepeatValues>, date = WEDNESDAY) {
  const repeat = { ...defaultRepeat(date), weekdays: ['TU' as const], ...overrides }
  return repeatError(i18n.getFixedT('en'), repeat, date, 'en-GB')
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-08-20T10:00:00Z') })
})

describe('defaultRepeat', () => {
  it('ends 12 weeks later and has no error', () => {
    expect(defaultRepeat(WEDNESDAY).endDate).toBe('2026-11-25')
    expect(error({})).toBeUndefined()
  })
})

describe('repeatWeekdays', () => {
  it('is the weekday of the date until the tutor picks days', () => {
    expect(repeatWeekdays(defaultRepeat(WEDNESDAY), WEDNESDAY)).toEqual(['WE'])
    expect(repeatWeekdays({ ...defaultRepeat(WEDNESDAY), weekdays: ['MO'] }, WEDNESDAY)).toEqual([
      'MO',
    ])
    expect(repeatWeekdays(defaultRepeat(''), '')).toEqual([])
  })
})

describe('repeatError', () => {
  it.each([
    ['', 'Pick the last day.'],
    ['2026-09-07', 'Pick 8 September or a later day.'],
    ['2026-09-08', undefined],
    ['2027-09-07', undefined],
    ['2027-09-08', 'A series lasts up to 52 weeks. Pick 7 September 2027 or an earlier day.'],
  ])('checks the last day %j against the first lesson on Tuesday', (endDate, expected) => {
    expect(error({ endDate })).toBe(expected)
  })

  it.each([
    ['', 1, 'Enter a number from 1 to 53.'],
    ['0', 1, 'Enter a number from 1 to 53.'],
    ['1.5', 1, 'Enter a number from 1 to 53.'],
    ['54', 1, 'Enter a number from 1 to 53.'],
    ['53', 1, undefined],
    ['1', 1, undefined],
    ['15', 4, 'Enter a number from 1 to 14.'],
    ['14', 4, undefined],
  ])(
    'checks %j lessons every %i weeks against 52 weeks',
    (lessonCount, intervalWeeks, expected) => {
      expect(error({ ends: 'after', lessonCount, intervalWeeks })).toBe(expected)
    },
  )

  it('leaves a missing date to the error of the date', () => {
    expect(error({}, '')).toBeUndefined()
  })
})
