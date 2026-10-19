import { describe, expect, it } from 'vitest'

import { titleFromFileName } from './file-name'

describe('titleFromFileName', () => {
  it('drops the extension', () => {
    expect(titleFromFileName('worksheet.pdf')).toBe('worksheet')
  })

  it('drops only the last extension', () => {
    expect(titleFromFileName('archive.tar.gz')).toBe('archive.tar')
  })

  it('keeps a name that is only an extension', () => {
    expect(titleFromFileName('.env')).toBe('.env')
  })

  it('caps the title at 255 characters', () => {
    expect(titleFromFileName(`${'a'.repeat(300)}.pdf`)).toHaveLength(255)
  })
})
