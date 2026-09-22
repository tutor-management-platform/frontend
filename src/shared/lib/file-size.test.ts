import { describe, expect, it } from 'vitest'

import { formatFileSize } from './file-size'

describe('formatFileSize', () => {
  it('keeps small files in bytes without decimals', () => {
    expect(formatFileSize(512, 'en')).toBe('512 byte')
  })

  it('stays in bytes right below the unit boundary', () => {
    expect(formatFileSize(1023, 'en')).toBe('1,023 byte')
    expect(formatFileSize(1024, 'en')).toBe('1 kB')
  })

  it('steps up to the largest fitting unit', () => {
    expect(formatFileSize(24_576, 'en')).toBe('24 kB')
    expect(formatFileSize(5_242_880, 'en')).toBe('5 MB')
    expect(formatFileSize(2_147_483_648, 'en')).toBe('2 GB')
  })

  it('rounds to one decimal above bytes', () => {
    expect(formatFileSize(1_600_000, 'en')).toBe('1.5 MB')
  })

  it('localizes the unit and the separator', () => {
    expect(formatFileSize(1_600_000, 'uk')).toBe('1,5 МБ')
  })

  it('treats a negative size as empty', () => {
    expect(formatFileSize(-1, 'en')).toBe('0 byte')
  })
})
