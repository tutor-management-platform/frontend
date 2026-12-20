import { formatMoney, toAmount } from './money'

describe('toAmount', () => {
  it.each([
    ['25.50', 25.5],
    ['0', 0],
    [null, undefined],
    [undefined, undefined],
  ])('reads %s as %s', (wire, amount) => {
    expect(toAmount(wire)).toBe(amount)
  })

  it('refuses a value that is not a decimal string', () => {
    expect(() => toAmount('abc')).toThrow('expected a decimal string')
  })
})

describe('formatMoney', () => {
  it.each([
    ['en', 'PLN', 'zł 50.00'],
    ['pl', 'PLN', '50,00 zł'],
    ['en', 'EUR', '€50.00'],
  ])('writes 50 %s %s with the currency symbol', (locale, currency, text) => {
    expect(formatMoney(50, currency, locale).replace(/\s/g, ' ')).toBe(text)
  })
})
