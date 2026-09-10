import { describe, expect, it } from 'vitest'
import { FileImageIcon, FileTextIcon, FileTypeIcon, PaperclipIcon } from 'lucide-react'

import { FILE_KIND_ICONS, fileExtensionOf, fileKindOf, isPreviewable } from './file-kind'

describe('fileKindOf', () => {
  it.each([
    ['application/pdf', 'pdf'],
    ['image/png', 'image'],
    ['video/mp4', 'video'],
    ['audio/mpeg', 'audio'],
    ['text/markdown', 'text'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'document'],
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'spreadsheet'],
    ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'presentation'],
    ['application/zip', 'archive'],
    ['application/octet-stream', 'other'],
  ])('maps %s to %s', (mimeType, expected) => {
    expect(fileKindOf(mimeType)).toBe(expected)
  })

  it('ignores casing and charset parameters', () => {
    expect(fileKindOf('TEXT/PLAIN; charset=utf-8')).toBe('text')
  })
})

describe('FILE_KIND_ICONS', () => {
  it('gives each kind its own icon', () => {
    expect(FILE_KIND_ICONS[fileKindOf('application/pdf')]).toBe(FileTextIcon)
    expect(FILE_KIND_ICONS[fileKindOf('image/jpeg')]).toBe(FileImageIcon)
    expect(FILE_KIND_ICONS[fileKindOf('application/msword')]).toBe(FileTypeIcon)
    expect(FILE_KIND_ICONS[fileKindOf('application/x-thing')]).toBe(PaperclipIcon)
  })
})

describe('isPreviewable', () => {
  it.each(['application/pdf', 'image/png', 'video/webm', 'audio/ogg', 'text/plain'])(
    'opens %s in a tab',
    (mimeType) => {
      expect(isPreviewable(mimeType)).toBe(true)
    },
  )

  it.each([
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
    'application/octet-stream',
  ])('only downloads %s', (mimeType) => {
    expect(isPreviewable(mimeType)).toBe(false)
  })
})

describe('fileExtensionOf', () => {
  it('uppercases the extension', () => {
    expect(fileExtensionOf('present-perfect.pdf')).toBe('PDF')
    expect(fileExtensionOf('notes.final.docx')).toBe('DOCX')
  })

  it('has nothing to show for a name without one', () => {
    expect(fileExtensionOf('README')).toBeUndefined()
  })

  it('skips a suffix too long to be an extension', () => {
    expect(fileExtensionOf('archive.something')).toBeUndefined()
  })
})
