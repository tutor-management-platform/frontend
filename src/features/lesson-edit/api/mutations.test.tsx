import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { useUpdateLesson } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const rangeKey = queryKeys.lessons.range('2026-08-31T22:00:00Z', '2026-09-07T22:00:00Z')
const detailKey = queryKeys.lessons.detail(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderUpdateLesson() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(rangeKey, [])
  queryClient.setQueryData(detailKey, {})
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { ...renderHook(() => useUpdateLesson(UUID.lesson), { wrapper: Wrapper }), queryClient }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useUpdateLesson', () => {
  it('patches the lesson with the body as given', async () => {
    let sent: unknown
    server.use(
      http.patch('*/api/lessons/:lessonId', async ({ request, params }) => {
        expect(params.lessonId).toBe(UUID.lesson)
        sent = await request.json()
        return HttpResponse.json(lessonResponse({ title: 'Past perfect' }))
      }),
    )
    const { result } = renderUpdateLesson()

    await result.current.mutateAsync({ title: 'Past perfect', description: null })

    expect(sent).toEqual({ title: 'Past perfect', description: null })
  })

  it('refreshes the calendar and the lesson details', async () => {
    server.use(http.patch('*/api/lessons/:lessonId', () => HttpResponse.json(lessonResponse())))
    const { result, queryClient } = renderUpdateLesson()

    await result.current.mutateAsync({ title: 'Past perfect' })

    expect(queryClient.getQueryState(rangeKey)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true)
  })

  it('refreshes finances: the lesson changes what was earned', async () => {
    server.use(http.patch('*/api/lessons/:lessonId', () => HttpResponse.json(lessonResponse())))
    const { result, queryClient } = renderUpdateLesson()

    await result.current.mutateAsync({ price: 150 })

    expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([true, true])
  })

  it('refreshes the details of a lesson that is gone so they show it', async () => {
    server.use(
      http.patch('*/api/lessons/:lessonId', () =>
        HttpResponse.json({ message: 'Lesson not found' }, { status: 404 }),
      ),
    )
    const { result, queryClient } = renderUpdateLesson()

    await expect(result.current.mutateAsync({ title: 'Past perfect' })).rejects.toThrow()

    expect(toast.error).toHaveBeenCalledWith('Lesson not found')
    await waitFor(() => expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true))
  })

  it('keeps the cache on other failures', async () => {
    server.use(http.patch('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 500 })))
    const { result, queryClient } = renderUpdateLesson()

    await expect(result.current.mutateAsync({ title: 'Past perfect' })).rejects.toThrow()

    expect(toast.error).toHaveBeenCalled()
    expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(false)
  })
})
