import { describeMeetingUrl, isGoogleMeetUrl } from './meeting'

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

describe('describeMeetingUrl', () => {
  it('names a Meet link by its code', () => {
    expect(describeMeetingUrl('https://meet.google.com/abc-mnop-xyz?authuser=1')).toEqual({
      kind: 'meet',
      detail: 'abc-mnop-xyz',
    })
  })

  it('splits any other link into host and path', () => {
    expect(describeMeetingUrl('https://zoom.us/j/1?pwd=x')).toEqual({
      kind: 'link',
      label: 'zoom.us',
      detail: '/j/1?pwd=x',
    })
  })

  it('drops a bare root path', () => {
    expect(describeMeetingUrl('https://example.com/')).toEqual({
      kind: 'link',
      label: 'example.com',
      detail: '',
    })
  })

  it('keeps an invalid string as the label', () => {
    expect(describeMeetingUrl('not a url')).toEqual({
      kind: 'link',
      label: 'not a url',
      detail: '',
    })
  })
})
