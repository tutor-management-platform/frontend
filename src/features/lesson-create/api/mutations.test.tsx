import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { lessonResponse } from '@/test/fixtures'
import { useCreateLesson } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const rangeKey = queryKeys.lessons.range('2026-08-31T22:00:00Z', '2026-09-07T22:00:00Z')
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderCreateLesson() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(rangeKey, [])
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { ...renderHook(() => useCreateLesson(), { wrapper: Wrapper }), queryClient }
}

describe('useCreateLesson', () => {
  it('refreshes the calendar and finances: a past lesson is already earned', async () => {
    server.use(http.post('*/api/lessons', () => HttpResponse.json(lessonResponse(), { status: 201 })))
    const { result, queryClient } = renderCreateLesson()

    await result.current.mutateAsync({ scheduledStart: '2026-09-01T10:00:00Z', durationMinutes: 60 })

    expect(queryClient.getQueryState(rangeKey)?.isInvalidated).toBe(true)
    expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([true, true])
  })
})
