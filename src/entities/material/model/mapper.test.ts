import {
  materialResponse,
  materialSummaryResponse,
  workspaceMaterialResponse,
} from '@/test/fixtures'
import { toAttachedMaterial, toMaterial, toMaterialFromSummary } from './mapper'

describe('toMaterial', () => {
  it('keeps the file facts untouched', () => {
    const mapped = toMaterial(materialResponse())

    expect(mapped.id).toBe('12121212-1212-4121-8121-121212121212')
    expect(mapped.title).toBe('Present perfect')
    expect(mapped.fileName).toBe('present-perfect.pdf')
    expect(mapped.mimeType).toBe('application/pdf')
    expect(mapped.fileSizeBytes).toBe(24_576)
    expect(mapped.createdAt).toBe('2026-09-01T10:00:00Z')
    expect(mapped.updatedAt).toBe('2026-09-01T10:00:00Z')
  })

  it('reads the description the API sends', () => {
    expect(toMaterial(materialResponse()).description).toBe('Bring the workbook')
  })

  it('turns a missing description into an empty string the form can bind to', () => {
    expect(toMaterial(materialResponse({ description: null })).description).toBe('')
  })

  it('turns an absent category into an optional domain field', () => {
    expect(toMaterial(materialResponse()).categoryId).toBeUndefined()
  })

  it('keeps the category when the material has one', () => {
    const mapped = toMaterial(
      materialResponse({ categoryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }),
    )

    expect(mapped.categoryId).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
  })
})

describe('toMaterialFromSummary', () => {
  it('carries the description the list endpoint returns', () => {
    expect(toMaterialFromSummary(materialSummaryResponse()).description).toBe(
      'Bring the workbook',
    )
  })

  it('turns a missing description into an empty string', () => {
    expect(
      toMaterialFromSummary(materialSummaryResponse({ description: null })).description,
    ).toBe('')
  })

  it('has no updatedAt to report', () => {
    expect(toMaterialFromSummary(materialSummaryResponse()).updatedAt).toBeUndefined()
  })

  it('maps the same shape as the detail mapper', () => {
    const fromSummary = toMaterialFromSummary(materialSummaryResponse())
    const fromDetail = toMaterial(materialResponse())

    expect(fromSummary).toEqual({ ...fromDetail, updatedAt: undefined })
  })

  it('turns an absent category into an optional domain field', () => {
    expect(toMaterialFromSummary(materialSummaryResponse()).categoryId).toBeUndefined()
  })
})

describe('toAttachedMaterial', () => {
  it('keeps the attachment time apart from the upload time', () => {
    const mapped = toAttachedMaterial(workspaceMaterialResponse())

    expect(mapped.attachedAt).toBe('2026-09-10T10:00:00Z')
    expect(mapped.createdAt).toBe('2026-09-01T10:00:00Z')
  })

  it('maps the material fields the same way the list mapper does', () => {
    const dto = workspaceMaterialResponse()

    expect(toAttachedMaterial(dto)).toEqual({
      ...toMaterialFromSummary(dto),
      attachedAt: dto.attachedAt,
    })
  })

  it('turns a missing description into an empty string', () => {
    expect(toAttachedMaterial(workspaceMaterialResponse({ description: null })).description).toBe(
      '',
    )
  })

  it('turns an absent category into an optional domain field', () => {
    expect(toAttachedMaterial(workspaceMaterialResponse()).categoryId).toBeUndefined()
  })
})
