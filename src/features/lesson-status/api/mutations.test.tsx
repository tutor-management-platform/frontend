import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { queryKeys } from '@/shared/api'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { useChangeLessonStatus } from './mutations'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const detailKey = queryKeys.lessons.detail(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderChangeStatus() {
  const queryClient = testQueryClient()
  queryClient.setQueryData(detailKey, {})
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  const Wrapper = queryWrapper(queryClient)

  return {
    ...renderHook(() => useChangeLessonStatus(UUID.lesson), { wrapper: Wrapper }),
    queryClient,
  }
}

describe('useChangeLessonStatus', () => {
  it('refreshes the lesson and finances: status decides what a lesson charges', async () => {
    server.use(
      http.patch('*/api/v1/lessons/:lessonId/status', () =>
        dataResponse(lessonResponse({ status: 'CANCELLED' })),
      ),
    )
    const { result, queryClient } = renderChangeStatus()

    await result.current.mutateAsync({ status: 'CANCELLED', chargeable: false })

    expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([
      true,
      true,
    ])
  })

  it('keeps finances when the change fails', async () => {
    server.use(
      http.patch('*/api/v1/lessons/:lessonId/status', () => new HttpResponse(null, { status: 500 })),
    )
    const { result, queryClient } = renderChangeStatus()

    await expect(result.current.mutateAsync({ status: 'CANCELLED' })).rejects.toThrow()

    expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([
      false,
      false,
    ])
  })
})
