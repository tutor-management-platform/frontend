import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { materialResponse, UUID } from '@/test/fixtures'
import { useAssignMaterialCategory, useEditMaterial } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const edit = {
  path: { material_id: UUID.material },
  body: { title: 'Past perfect', description: 'Bring the workbook' },
}

function renderMutationHook<T>(useHook: () => T) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { ...renderHook(useHook, { wrapper: Wrapper }), invalidate }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useEditMaterial', () => {
  it('returns the updated row and confirms the save', async () => {
    let sent: Record<string, unknown> | undefined

    server.use(
      http.patch('*/api/materials/:id', async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(materialResponse({ title: 'Past perfect' }))
      }),
    )

    const { result } = renderMutationHook(useEditMaterial)
    const material = await result.current.mutateAsync(edit)

    expect(sent).toEqual({ title: 'Past perfect', description: 'Bring the workbook' })
    expect(material.title).toBe('Past perfect')
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Material updated'))
    expect(toast.error).not.toHaveBeenCalled()
  })

  it.each([
    ['gone', 404],
    ['forbidden', 403],
    ['backend failure', 500],
  ])('tells the user the save failed — %s', async (_case, status) => {
    server.use(http.patch('*/api/materials/:id', () => new HttpResponse(null, { status })))

    const { result } = renderMutationHook(useEditMaterial)
    await expect(result.current.mutateAsync(edit)).rejects.toThrow()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('The changes could not be saved. Try again.'),
    )
    // The localized copy is the only toast: the request opts out of the global
    // interceptor toast so the backend message is not reported on top of it.
    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()
  })
})

describe('useAssignMaterialCategory', () => {
  it('patches only the category and names the destination', async () => {
    let sent: Record<string, unknown> | undefined

    server.use(
      http.patch('*/api/materials/:id', async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(materialResponse({ categoryId: UUID.materialCategory }))
      }),
    )

    const { result, invalidate } = renderMutationHook(useAssignMaterialCategory)
    await result.current.mutateAsync({
      materialId: UUID.material,
      categoryId: UUID.materialCategory,
      categoryName: 'Grammar',
    })

    // The title/description the user never touched must stay out of the body.
    expect(sent).toEqual({ categoryId: UUID.materialCategory })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Moved to Grammar'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.materials.all })
  })

  it('reports the removal when the material leaves every category', async () => {
    let sent: Record<string, unknown> | undefined

    server.use(
      http.patch('*/api/materials/:id', async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(materialResponse({ categoryId: null }))
      }),
    )

    const { result } = renderMutationHook(useAssignMaterialCategory)
    await result.current.mutateAsync({ materialId: UUID.material, categoryId: null })

    expect(sent).toEqual({ categoryId: null })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Category removed'))
  })
})
