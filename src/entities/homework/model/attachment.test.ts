import { attachmentLabel, toHomeworkAttachment } from './attachment'

describe('toHomeworkAttachment', () => {
  it('drops the fields the API leaves empty', () => {
    expect(
      toHomeworkAttachment({
        id: 'a1',
        kind: 'LINK',
        source: 'UPLOAD',
        name: null,
        attachedAt: '2026-10-04T10:07:00Z',
        url: 'https://youtube.com/watch?v=1',
      }),
    ).toEqual({
      id: 'a1',
      kind: 'LINK',
      source: 'UPLOAD',
      name: undefined,
      attachedAt: '2026-10-04T10:07:00Z',
      mimeType: undefined,
      fileSizeBytes: undefined,
      url: 'https://youtube.com/watch?v=1',
    })
  })
})

describe('attachmentLabel', () => {
  const link = { id: 'a1', kind: 'LINK', source: 'UPLOAD', attachedAt: '' } as const

  it('prefers the name', () => {
    expect(attachmentLabel({ ...link, name: 'Reading', url: 'https://a.io/x' })).toBe('Reading')
  })

  it('falls back to the host of an unnamed link', () => {
    expect(attachmentLabel({ ...link, url: 'https://www.youtube.com/watch?v=1' })).toBe(
      'www.youtube.com',
    )
  })
})
