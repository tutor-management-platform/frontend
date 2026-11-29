import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { UUID } from '@/test/fixtures'
import { useDeleteLesson } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const rangeKey = queryKeys.lessons.range('2026-08-31T22:00:00Z', '2026-09-07T22:00:00Z')
const detailKey = queryKeys.lessons.detail(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderDeleteLesson() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(rangeKey, [])
  queryClient.setQueryData(detailKey, {})
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { ...renderHook(() => useDeleteLesson(UUID.lesson), { wrapper: Wrapper }), queryClient }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useDeleteLesson', () => {
  it('deletes the lesson', async () => {
    let deleted: unknown
    server.use(
      http.delete('*/api/lessons/:lessonId', ({ params }) => {
        deleted = params.lessonId
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { result } = renderDeleteLesson()

    await result.current.mutateAsync()

    expect(deleted).toBe(UUID.lesson)
  })

  it('refreshes the calendar and the lesson details', async () => {
    server.use(http.delete('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 204 })))
    const { result, queryClient } = renderDeleteLesson()

    await result.current.mutateAsync()

    await waitFor(() => expect(queryClient.getQueryState(rangeKey)?.isInvalidated).toBe(true))
    expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true)
  })

  it('refreshes finances: the lesson changes what was earned', async () => {
    server.use(http.delete('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 204 })))
    const { result, queryClient } = renderDeleteLesson()

    await result.current.mutateAsync()

    await waitFor(() =>
      expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([true, true]),
    )
  })

  it('refreshes the details of a lesson that is gone so they show it', async () => {
    server.use(
      http.delete('*/api/lessons/:lessonId', () =>
        HttpResponse.json({ message: 'Lesson not found' }, { status: 404 }),
      ),
    )
    const { result, queryClient } = renderDeleteLesson()

    await expect(result.current.mutateAsync()).rejects.toThrow()

    expect(toast.error).toHaveBeenCalledWith('Lesson not found')
    await waitFor(() => expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true))
  })
})
