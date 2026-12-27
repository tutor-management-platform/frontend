import { seriesDates } from './dates'

describe('seriesDates', () => {
  it('counts the weeks of an interval from the Monday of the first lesson', () => {
    expect(seriesDates(['MO', 'TH'], 2, '2026-09-02', '2026-10-01')).toEqual([
      '2026-09-03',
      '2026-09-14',
      '2026-09-17',
      '2026-09-28',
      '2026-10-01',
    ])
  })

  it('starts on the first chosen weekday after a date that is not one', () => {
    expect(seriesDates(['TU'], 3, '2026-09-02', '2026-10-20')).toEqual([
      '2026-09-08',
      '2026-09-29',
      '2026-10-20',
    ])
  })

  it('goes on over the end of a year', () => {
    expect(seriesDates(['TU', 'FR'], 1, '2026-12-29', '2027-01-07')).toEqual([
      '2026-12-29',
      '2027-01-01',
      '2027-01-05',
    ])
  })

  it('has no days without weekdays or when it ends before the first lesson', () => {
    expect(seriesDates([], 1, '2026-09-01', '2026-10-01')).toEqual([])
    expect(seriesDates(['MO'], 1, '2026-09-01', '2026-09-06')).toEqual([])
  })
})
