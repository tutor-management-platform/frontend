import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { meetingResponse, zoomMeetingResponse } from '@/test/fixtures'
import { useCreateMeeting, useMeetingLink } from './meeting'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function wrapper() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { Wrapper, invalidate }
}

function renderMutation() {
  const { Wrapper, invalidate } = wrapper()
  return { ...renderHook(() => useCreateMeeting(), { wrapper: Wrapper }), invalidate }
}

function failWith(status: number) {
  server.use(
    http.post('*/api/v1/lessons/meetings', () =>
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
  it('returns the generated Meet link and its space', async () => {
    const { result } = renderMutation()

    await expect(result.current.mutateAsync('GOOGLE_MEET')).resolves.toEqual(meetingResponse())
  })

  it('asks the backend for the chosen platform', async () => {
    let sent: unknown
    server.use(
      http.post('*/api/v1/lessons/meetings', async ({ request }) => {
        sent = await request.json()
        return dataResponse(zoomMeetingResponse())
      }),
    )
    const { result } = renderMutation()

    await expect(result.current.mutateAsync('ZOOM')).resolves.toEqual(zoomMeetingResponse())
    expect(sent).toEqual({ platform: 'ZOOM' })
  })

  it.each([
    ['GOOGLE_MEET', 'Turn on Google Meet in Settings → Integrations, then try again.'],
    ['ZOOM', 'Turn on Zoom in Settings → Integrations, then try again.'],
  ] as const)('points the tutor to settings when %s is off', async (platform, message) => {
    failWith(409)
    const { result, invalidate } = renderMutation()

    result.current.mutate(platform)

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['integrations'] })
  })

  it('asks to wait when new links are rate-limited', async () => {
    failWith(429)
    const { result } = renderMutation()

    result.current.mutate('GOOGLE_MEET')

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Too many new links in a row. Try again later.'),
    )
  })

  it.each([
    ['GOOGLE_MEET', 'Google Meet did not create a link. Try again.'],
    ['ZOOM', 'Zoom did not create a link. Try again.'],
  ] as const)('asks to retry when %s fails', async (platform, message) => {
    failWith(502)
    const { result } = renderMutation()

    result.current.mutate(platform)

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message))
  })
})

describe('useMeetingLink', () => {
  function renderLink() {
    const { Wrapper } = wrapper()
    return renderHook(() => useMeetingLink(), { wrapper: Wrapper })
  }

  it('hands back the generated meeting only for its own link', async () => {
    const { result } = renderLink()
    const zoom = zoomMeetingResponse()

    await act(() => result.current.generate('ZOOM'))

    expect(result.current.meetingFor(zoom.meetingUrl)).toEqual({
      meetingPlatform: 'ZOOM',
      meetingId: '85746065432',
    })
    expect(result.current.meetingFor('https://zoom.us/j/1')).toEqual({})
  })

  it('reports which platform is being created', async () => {
    let release = () => {}
    server.use(
      http.post('*/api/v1/lessons/meetings', async () => {
        await new Promise<void>((resolve) => (release = resolve))
        return dataResponse(zoomMeetingResponse())
      }),
    )
    const { result } = renderLink()
    expect(result.current.pending).toBeNull()

    act(() => void result.current.generate('ZOOM'))

    await waitFor(() => expect(result.current.pending).toBe('ZOOM'))
    release()
    await waitFor(() => expect(result.current.pending).toBeNull())
  })
})
