import { QueryClient } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { queryKeys } from '@/shared/api'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { lessonParticipantResponse, UUID } from '@/test/fixtures'
import { useMarkAbsent, useMarkPresent } from './mutations'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const attendanceKey = queryKeys.lessons.attendance(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function wrapper() {
  const queryClient = testQueryClient()
  queryClient.setQueryData(attendanceKey, [])
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  const Wrapper = queryWrapper(queryClient)

  return { queryClient, wrapper: Wrapper }
}

function invalidated(queryClient: QueryClient) {
  return [attendanceKey, ...financeKeys].map((key) => queryClient.getQueryState(key)?.isInvalidated)
}

describe('lesson attendance', () => {
  it('refreshes finances after an absence: an uncharged one comes off the bill', async () => {
    server.use(
      http.put('*/api/v1/lessons/:lessonId/attendance/:tutorStudentId', () =>
        dataResponse(
          lessonParticipantResponse({ status: 'ABSENT', chargeable: false, notified: true }),
        ),
      ),
    )
    const { queryClient, wrapper: Wrapper } = wrapper()
    const { result } = renderHook(() => useMarkAbsent(UUID.lesson, UUID.rosterEntry), {
      wrapper: Wrapper,
    })

    await result.current.mutateAsync({ chargeable: false, notified: true })

    expect(invalidated(queryClient)).toEqual([true, true, true])
  })

  it('refreshes finances after marking the student present again', async () => {
    server.use(
      http.delete(
        '*/api/v1/lessons/:lessonId/attendance/:tutorStudentId',
        () => new HttpResponse(null, { status: 204 }),
      ),
    )
    const { queryClient, wrapper: Wrapper } = wrapper()
    const { result } = renderHook(() => useMarkPresent(UUID.lesson, UUID.rosterEntry), {
      wrapper: Wrapper,
    })

    await result.current.mutateAsync()

    expect(invalidated(queryClient)).toEqual([true, true, true])
  })
})
