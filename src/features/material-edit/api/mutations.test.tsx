import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { materialResponse, UUID } from '@/test/fixtures'
import { useAssignMaterialCategory } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderAssignHook() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { ...renderHook(() => useAssignMaterialCategory(), { wrapper: Wrapper }), invalidate }
}

beforeEach(() => {
  vi.clearAllMocks()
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

    const { result, invalidate } = renderAssignHook()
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

    const { result } = renderAssignHook()
    await result.current.mutateAsync({ materialId: UUID.material, categoryId: null })

    expect(sent).toEqual({ categoryId: null })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Category removed'))
  })
})
