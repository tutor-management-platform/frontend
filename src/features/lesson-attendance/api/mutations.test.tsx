import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { lessonParticipantResponse, UUID } from '@/test/fixtures'
import { useMarkAbsent, useMarkPresent } from './mutations'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const attendanceKey = queryKeys.lessons.attendance(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function wrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(attendanceKey, [])
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { queryClient, wrapper: Wrapper }
}

function invalidated(queryClient: QueryClient) {
  return [attendanceKey, ...financeKeys].map((key) => queryClient.getQueryState(key)?.isInvalidated)
}

describe('lesson attendance', () => {
  it('refreshes finances after an absence: an uncharged one comes off the bill', async () => {
    server.use(
      http.put('*/api/lessons/:lessonId/attendance/:tutorStudentId', () =>
        HttpResponse.json(lessonParticipantResponse({ status: 'ABSENT', chargeable: false, notified: true })),
      ),
    )
    const { queryClient, wrapper: Wrapper } = wrapper()
    const { result } = renderHook(() => useMarkAbsent(UUID.lesson, UUID.rosterEntry), { wrapper: Wrapper })

    await result.current.mutateAsync({ chargeable: false, notified: true })

    expect(invalidated(queryClient)).toEqual([true, true, true])
  })

  it('refreshes finances after marking the student present again', async () => {
    server.use(
      http.delete(
        '*/api/lessons/:lessonId/attendance/:tutorStudentId',
        () => new HttpResponse(null, { status: 204 }),
      ),
    )
    const { queryClient, wrapper: Wrapper } = wrapper()
    const { result } = renderHook(() => useMarkPresent(UUID.lesson, UUID.rosterEntry), { wrapper: Wrapper })

    await result.current.mutateAsync()

    expect(invalidated(queryClient)).toEqual([true, true, true])
  })
})
