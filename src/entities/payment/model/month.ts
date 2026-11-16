// Months travel as 'YYYY-MM' keys; payment dates are plain 'YYYY-MM-DD' days,
// so the arithmetic stays in UTC and never meets a timezone.
export function monthRange(month: string): { from: string; to: string } {
  const [year, index] = month.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, index, 0)).getUTCDate()
  return { from: `${month}-01`, to: `${month}-${String(lastDay).padStart(2, '0')}` }
}

export function shiftMonth(month: string, delta: number): string {
  const [year, index] = month.split('-').map(Number)
  const shifted = new Date(Date.UTC(year, index - 1 + delta, 1))
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`
}
