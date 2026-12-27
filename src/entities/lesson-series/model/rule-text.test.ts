import { i18n } from '@/app/i18n'
import { formatDay, seriesRuleText, weekdayList } from './rule-text'

const rule = {
  weekdays: ['TU' as const, 'TH' as const],
  intervalWeeks: 1,
  startTime: '18:00',
  endDate: '2026-12-29',
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-08-20T10:00:00Z') })
})

describe('seriesRuleText', () => {
  it.each([
    ['en-GB', 1, 'Tuesday and Thursday, 18:00, until 29 December'],
    ['en-GB', 2, 'Tuesday and Thursday, every 2 weeks, 18:00, until 29 December'],
    ['pl-PL', 1, 'wtorek i czwartek, 18:00, do 29 grudnia'],
    ['pl-PL', 2, 'wtorek i czwartek, co 2 tygodnie, 18:00, do 29 grudnia'],
    ['uk-UA', 1, 'вівторок і четвер, 18:00, до 29 грудня'],
    ['uk-UA', 2, 'вівторок і четвер, кожні 2 тижні, 18:00, до 29 грудня'],
  ])('describes the rule in %s with an interval of %i', (locale, intervalWeeks, expected) => {
    const t = i18n.getFixedT(locale.slice(0, 2))

    expect(seriesRuleText(t, { ...rule, intervalWeeks }, locale)).toBe(expected)
  })
})

describe('weekdayList', () => {
  it('follows the calendar week of the locale', () => {
    expect(weekdayList(['MO', 'SU'], 'en-US', 'long')).toBe('Sunday and Monday')
    expect(weekdayList(['SU', 'MO'], 'en-GB', 'long')).toBe('Monday and Sunday')
    expect(weekdayList(['MO', 'WE', 'SU'], 'en-US', 'short')).toBe('Sun, Mon, Wed')
  })
})

describe('formatDay', () => {
  it('names the year only when it is not the current one', () => {
    expect(formatDay('2026-12-29', 'en-GB')).toBe('29 December')
    expect(formatDay('2027-01-05', 'en-GB')).toBe('5 January 2027')
  })
})
