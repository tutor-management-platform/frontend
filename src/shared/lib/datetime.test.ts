import {
  deviceTimezone,
  firstDayOfWeek,
  formatDate,
  formatTime,
  localDateKey,
  minutesIntoDay,
  shiftAnchor,
  visibleRange,
  wallClockToInstant,
} from './datetime'

const WARSAW = 'Europe/Warsaw'

describe('firstDayOfWeek', () => {
  it('is Sunday for en-US and Monday for uk', () => {
    expect(firstDayOfWeek('en-US')).toBe(0)
    expect(firstDayOfWeek('uk')).toBe(1)
  })
})

describe('deviceTimezone', () => {
  it('returns a non-empty IANA name', () => {
    expect(deviceTimezone().length).toBeGreaterThan(0)
  })
})

describe('visibleRange', () => {
  it('computes the September 2026 month grid in Warsaw (spec example)', () => {
    // Sep 1 2026 is a Tuesday; grid starts Monday Aug 31 00:00 CEST (UTC+2).
    const anchor = new Date('2026-09-15T12:00:00Z')
    expect(visibleRange('month', anchor, WARSAW, 1)).toEqual({
      from: '2026-08-30T22:00:00.000Z',
      to: '2026-10-11T22:00:00.000Z',
    })
  })

  it('computes a day window in Pacific/Kiritimati (UTC+14)', () => {
    // 2026-09-01T00:00Z is already Sep 1 14:00 local; the local day started
    // at Aug 31 10:00 UTC.
    const anchor = new Date('2026-09-01T00:00:00Z')
    expect(visibleRange('day', anchor, 'Pacific/Kiritimati', 1)).toEqual({
      from: '2026-08-31T10:00:00.000Z',
      to: '2026-09-01T10:00:00.000Z',
    })
  })

  it('respects weekStartsOn for the week window', () => {
    const anchor = new Date('2026-09-02T12:00:00Z') // Wednesday
    expect(visibleRange('week', anchor, 'UTC', 1).from).toBe('2026-08-31T00:00:00.000Z')
    expect(visibleRange('week', anchor, 'UTC', 0).from).toBe('2026-08-30T00:00:00.000Z')
  })

  it('keeps wall-clock boundaries across a DST fall-back inside the grid', () => {
    // Warsaw leaves DST on Oct 25 2026: that grid holds one 25-hour day, so
    // the window is 42 days plus one extra hour of absolute time.
    const anchor = new Date('2026-10-15T12:00:00Z')
    const { from, to } = visibleRange('month', anchor, WARSAW, 1)
    const hours = (Date.parse(to) - Date.parse(from)) / 3_600_000
    expect(hours).toBe(42 * 24 + 1)
  })
})

describe('shiftAnchor', () => {
  it('moves by one local month across DST', () => {
    const anchor = new Date('2026-10-15T12:00:00Z')
    const next = shiftAnchor('month', anchor, 1, WARSAW)
    expect(localDateKey(next, WARSAW)).toBe('2026-11-15')
  })

  it('moves by one day and one week', () => {
    const anchor = new Date('2026-09-02T12:00:00Z')
    expect(localDateKey(shiftAnchor('day', anchor, -1, 'UTC'), 'UTC')).toBe('2026-09-01')
    expect(localDateKey(shiftAnchor('week', anchor, 1, 'UTC'), 'UTC')).toBe('2026-09-09')
  })
})

describe('localDateKey', () => {
  it('assigns a late-UTC instant to the next local day', () => {
    expect(localDateKey('2026-09-01T23:30:00Z', WARSAW)).toBe('2026-09-02')
    expect(localDateKey('2026-09-01T23:30:00Z', 'UTC')).toBe('2026-09-01')
  })
})

describe('minutesIntoDay', () => {
  it('measures wall-clock minutes in the given zone', () => {
    expect(minutesIntoDay('2026-09-01T17:00:00Z', WARSAW)).toBe(19 * 60)
    expect(minutesIntoDay('2026-09-01T17:30:00Z', 'UTC')).toBe(17 * 60 + 30)
  })
})

describe('wallClockToInstant', () => {
  it('converts a wall-clock date+time in a zone to a UTC instant', () => {
    expect(wallClockToInstant('2026-09-01', '19:00', WARSAW)?.toISOString()).toBe(
      '2026-09-01T17:00:00.000Z',
    )
  })

  it('rejects a nonexistent local time inside the DST spring-forward gap', () => {
    // Warsaw jumps 02:00 → 03:00 on Mar 29 2026; 02:30 never happens.
    expect(wallClockToInstant('2026-03-29', '02:30', WARSAW)).toBeNull()
    expect(wallClockToInstant('2026-03-29', '03:30', WARSAW)).not.toBeNull()
  })
})

describe('formatTime / formatDate', () => {
  it('renders in the target zone and locale', () => {
    expect(formatTime('2026-09-01T17:00:00Z', WARSAW, 'uk')).toBe('19:00')
    expect(formatTime('2026-09-01T17:00:00Z', WARSAW, 'en-US')).toMatch(/7:00/)
    expect(formatDate('2026-09-01T17:00:00Z', WARSAW, 'en-US')).toMatch(/Sep/)
  })
})
