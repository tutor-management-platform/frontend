import { segmentsForDay } from './segments'

const WARSAW = 'Europe/Warsaw'

const lesson = (scheduledStart: string, durationMinutes = 60) => ({
  scheduledStart,
  durationMinutes,
})

describe('segmentsForDay', () => {
  it('splits a lesson that runs over midnight between both days', () => {
    const late = lesson('2026-09-01T21:30:00Z')

    expect(segmentsForDay([late], '2026-09-01', WARSAW)).toMatchObject([
      { startMin: 23 * 60 + 30, endMin: 24 * 60 },
    ])
    expect(segmentsForDay([late], '2026-09-02', WARSAW)).toMatchObject([
      { startMin: 0, endMin: 30 },
    ])
  })

  it('keeps a lesson that ends exactly at midnight on its own day only', () => {
    const late = lesson('2026-09-01T21:00:00Z')

    expect(segmentsForDay([late], '2026-09-01', WARSAW)).toHaveLength(1)
    expect(segmentsForDay([late], '2026-09-02', WARSAW)).toEqual([])
  })

  it('puts overlapping lessons side by side and the next one at full width', () => {
    const lessons = [
      lesson('2026-09-01T10:00:00Z', 90),
      lesson('2026-09-01T11:00:00Z'),
      lesson('2026-09-01T12:00:00Z'),
    ]

    expect(segmentsForDay(lessons, '2026-09-01', WARSAW)).toMatchObject([
      { col: 0, cols: 2 },
      { col: 1, cols: 2 },
      { col: 0, cols: 1 },
    ])
  })
})
