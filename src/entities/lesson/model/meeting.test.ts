import { isGoogleMeetUrl } from './meeting'

describe('isGoogleMeetUrl', () => {
  it.each([
    'https://meet.google.com/abc-mnop-xyz',
    'https://meet.google.com/abc-mnop-xyz?authuser=1',
    '  https://meet.google.com/abc-mnop-xyz  ',
    'https://MEET.google.com/abc-mnop-xyz',
  ])('recognises %s', (url) => {
    expect(isGoogleMeetUrl(url)).toBe(true)
  })

  it.each([
    '',
    'meet.google.com/abc-mnop-xyz',
    'https://zoom.us/j/123',
    'https://meet.google.com.evil.example/abc',
    'https://evil.example/meet.google.com',
    'javascript:alert(1)//meet.google.com',
  ])('rejects %s', (url) => {
    expect(isGoogleMeetUrl(url)).toBe(false)
  })
})
