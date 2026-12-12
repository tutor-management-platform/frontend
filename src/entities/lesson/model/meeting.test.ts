import { describeMeetingUrl, meetingPlatformOf } from './meeting'

describe('meetingPlatformOf', () => {
  it.each([
    'https://meet.google.com/abc-mnop-xyz',
    'https://meet.google.com/abc-mnop-xyz?authuser=1',
    '  https://meet.google.com/abc-mnop-xyz  ',
    'https://MEET.google.com/abc-mnop-xyz',
  ])('recognises the Meet link %s', (url) => {
    expect(meetingPlatformOf(url)).toBe('GOOGLE_MEET')
  })

  it.each([
    'https://zoom.us/j/85746065432',
    'https://us05web.zoom.us/j/85746065432?pwd=abc',
    'https://ZOOM.US/my/ada',
  ])('recognises the Zoom link %s', (url) => {
    expect(meetingPlatformOf(url)).toBe('ZOOM')
  })

  it.each([
    '',
    'meet.google.com/abc-mnop-xyz',
    'http://zoom.us/j/1',
    'https://meet.google.com.evil.example/abc',
    'https://evil.example/meet.google.com',
    'https://notzoom.us/j/1',
    'https://zoom.us.evil.example/j/1',
    'javascript:alert(1)//meet.google.com',
  ])('recognises no platform in %s', (url) => {
    expect(meetingPlatformOf(url)).toBeUndefined()
  })
})

describe('describeMeetingUrl', () => {
  it('names a Meet link by its code', () => {
    expect(describeMeetingUrl('https://meet.google.com/abc-mnop-xyz?authuser=1')).toEqual({
      kind: 'platform',
      platform: 'GOOGLE_MEET',
      detail: 'abc-mnop-xyz',
    })
  })

  it('names a Zoom link by its meeting number and hides the passcode', () => {
    expect(describeMeetingUrl('https://us05web.zoom.us/j/85746065432?pwd=abc')).toEqual({
      kind: 'platform',
      platform: 'ZOOM',
      detail: '85746065432',
    })
  })

  it('splits any other link into host and path', () => {
    expect(describeMeetingUrl('https://teams.example/l/meet?id=1')).toEqual({
      kind: 'link',
      label: 'teams.example',
      detail: '/l/meet?id=1',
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
