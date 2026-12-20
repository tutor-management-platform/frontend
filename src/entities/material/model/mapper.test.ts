import {
  materialResponse,
  materialSummaryResponse,
  workspaceMaterialResponse,
} from '@/test/fixtures'
import { toAttachedMaterial, toMaterial, toMaterialFromSummary } from './mapper'

const CATEGORY = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

describe.each([
  ['toMaterial', () => toMaterial(materialResponse({ description: null }))],
  [
    'toMaterialFromSummary',
    () => toMaterialFromSummary(materialSummaryResponse({ description: null })),
  ],
  [
    'toAttachedMaterial',
    () => toAttachedMaterial(workspaceMaterialResponse({ description: null })),
  ],
])('%s', (_, map) => {
  it('gives the form an empty description and no category when the API sends none', () => {
    expect(map()).toMatchObject({ description: '', categoryId: undefined })
  })
})

describe('toMaterial', () => {
  it('keeps the category when the material has one', () => {
    expect(toMaterial(materialResponse({ categoryId: CATEGORY })).categoryId).toBe(CATEGORY)
  })
})

describe('toMaterialFromSummary', () => {
  it('maps the same shape as the detail mapper, without updatedAt', () => {
    expect(toMaterialFromSummary(materialSummaryResponse())).toEqual({
      ...toMaterial(materialResponse()),
      updatedAt: undefined,
    })
  })
})

describe('toAttachedMaterial', () => {
  it('adds the attachment time to the list shape', () => {
    const dto = workspaceMaterialResponse()

    expect(toAttachedMaterial(dto)).toEqual({
      ...toMaterialFromSummary(dto),
      attachedAt: '2026-09-10T10:00:00Z',
    })
  })
})
