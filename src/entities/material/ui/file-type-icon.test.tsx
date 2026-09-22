import { render, screen } from '@testing-library/react'

import { FILE_KIND_TINTS, FileTypeIcon } from './file-type-icon'

describe('FileTypeIcon', () => {
  it('tints the well by file kind', () => {
    render(
      <div data-testid="wrapper">
        <FileTypeIcon mimeType="application/pdf" />
      </div>,
    )

    const well = screen.getByTestId('wrapper').firstElementChild
    expect(well).toHaveAttribute('data-kind', 'pdf')
    expect(well?.className).toContain('text-file-pdf')
  })

  it('falls back to the neutral well for an unknown type', () => {
    render(
      <div data-testid="wrapper">
        <FileTypeIcon mimeType="application/octet-stream" />
      </div>,
    )

    const well = screen.getByTestId('wrapper').firstElementChild
    expect(well).toHaveAttribute('data-kind', 'other')
    expect(well?.className).toContain('text-muted-foreground')
  })
})

describe('FILE_KIND_TINTS', () => {
  it('gives every recognized kind its own hue', () => {
    const recognized = Object.entries(FILE_KIND_TINTS).filter(([kind]) => kind !== 'other')
    const tints = recognized.map(([, tint]) => tint)

    expect(new Set(tints).size).toBe(recognized.length)
  })

  it('drives colour from theme tokens, never a raw literal', () => {
    for (const tint of Object.values(FILE_KIND_TINTS)) {
      expect(tint).not.toMatch(/#|oklch|rgb/)
    }
  })
})
