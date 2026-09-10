const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const

/**
 * Human file size through `Intl`, so the unit is localized ("2,4 МБ" / "2.4 MB")
 * instead of a hand-built string.
 */
export function formatFileSize(bytes: number, locale: string): string {
  let value = Math.max(bytes, 0)
  let unitIndex = 0

  while (value >= 1024 && unitIndex < UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: UNITS[unitIndex],
    unitDisplay: 'short',
    maximumFractionDigits: unitIndex === 0 ? 0 : 1,
  }).format(value)
}
