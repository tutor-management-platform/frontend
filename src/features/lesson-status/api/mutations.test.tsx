import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { useChangeLessonStatus } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const detailKey = queryKeys.lessons.detail(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderChangeStatus() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(detailKey, {})
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { ...renderHook(() => useChangeLessonStatus(UUID.lesson), { wrapper: Wrapper }), queryClient }
}

describe('useChangeLessonStatus', () => {
  it('refreshes the lesson and finances: status decides what a lesson charges', async () => {
    server.use(
      http.patch('*/api/lessons/:lessonId/status', () =>
        HttpResponse.json(lessonResponse({ status: 'CANCELLED' })),
      ),
    )
    const { result, queryClient } = renderChangeStatus()

    await result.current.mutateAsync({ status: 'CANCELLED', chargeable: false })

    expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([true, true])
  })

  it('keeps finances when the change fails', async () => {
    server.use(http.patch('*/api/lessons/:lessonId/status', () => new HttpResponse(null, { status: 500 })))
    const { result, queryClient } = renderChangeStatus()

    await expect(result.current.mutateAsync({ status: 'CANCELLED' })).rejects.toThrow()

    expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([false, false])
  })
})
