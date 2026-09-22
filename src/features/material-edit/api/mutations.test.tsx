import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { server } from '@/test/mocks/server'
import { materialResponse, UUID } from '@/test/fixtures'
import { useEditMaterial } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const edit = {
  path: { material_id: UUID.material },
  body: { title: 'Past perfect', description: 'Bring the workbook' },
}

function renderEditHook() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return renderHook(() => useEditMaterial(), { wrapper: Wrapper })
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

    const { result } = renderEditHook()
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

    const { result } = renderEditHook()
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
