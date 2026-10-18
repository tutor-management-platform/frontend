import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { meetingResponse } from '@/test/fixtures'
import { useCreateMeeting } from './meeting'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function renderMutation() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { ...renderHook(() => useCreateMeeting(), { wrapper }), invalidate }
}

function failWith(status: number) {
  server.use(
    http.post('*/api/lessons/meetings', () =>
      HttpResponse.json(
        { status, message: 'nope', timestamp: '2026-10-13T10:00:00Z' },
        { status },
      ),
    ),
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useCreateMeeting', () => {
  it('returns the generated link and its space', async () => {
    const { result } = renderMutation()

    await expect(result.current.mutateAsync()).resolves.toEqual(meetingResponse())
  })

  it('points the tutor to settings when Google Meet is off', async () => {
    failWith(409)
    const { result, invalidate } = renderMutation()

    result.current.mutate()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Turn on Google Meet in Settings → Integrations, then try again.',
      ),
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['integrations'] })
  })

  it('asks to wait when Google rate-limits new links', async () => {
    failWith(429)
    const { result } = renderMutation()

    result.current.mutate()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Too many new links in a row. Try again later.'),
    )
  })

  it('asks to retry when Google fails', async () => {
    failWith(502)
    const { result } = renderMutation()

    result.current.mutate()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Google Meet did not create a link. Try again.'),
    )
  })
})
