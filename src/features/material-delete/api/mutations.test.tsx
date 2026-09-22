import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { server } from '@/test/mocks/server'
import { UUID } from '@/test/fixtures'
import { useDeleteMaterial } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderDeleteHook() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return renderHook(() => useDeleteMaterial(), { wrapper: Wrapper })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useDeleteMaterial', () => {
  it('confirms the removal once the row is gone', async () => {
    server.use(
      http.delete('*/api/materials/:id', () => new HttpResponse(null, { status: 204 })),
    )

    const { result } = renderDeleteHook()
    await result.current.mutateAsync(UUID.material)

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Material deleted'))
    expect(toast.error).not.toHaveBeenCalled()
  })

  it.each([
    ['already deleted elsewhere', 404],
    ['no longer permitted', 403],
    ['backend failure', 500],
  ])('tells the user the delete failed — %s', async (_case, status) => {
    server.use(http.delete('*/api/materials/:id', () => new HttpResponse(null, { status })))

    const { result } = renderDeleteHook()
    await expect(result.current.mutateAsync(UUID.material)).rejects.toThrow()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('The material could not be deleted. Try again.'),
    )
    // The localized copy is the only toast: the request opts out of the global
    // interceptor toast so the backend message is not reported on top of it.
    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()
  })
})
