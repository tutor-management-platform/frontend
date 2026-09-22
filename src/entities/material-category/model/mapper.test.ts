import { materialCategoryResponse } from '@/test/fixtures'
import { toMaterialCategory } from './mapper'

describe('toMaterialCategory', () => {
  it('carries the identity and the name', () => {
    const mapped = toMaterialCategory(materialCategoryResponse())

    expect(mapped.id).toBe('14141414-1414-4141-8141-141414141414')
    expect(mapped.name).toBe('Grammar')
  })

  it('keeps both timestamps as sent', () => {
    const mapped = toMaterialCategory(
      materialCategoryResponse({ updatedAt: '2026-09-05T12:00:00Z' }),
    )

    expect(mapped.createdAt).toBe('2026-09-01T10:00:00Z')
    expect(mapped.updatedAt).toBe('2026-09-05T12:00:00Z')
  })
})
