import { renderHook } from '@testing-library/react'
import { http } from 'msw'

import { queryKeys } from '@/shared/api'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { lessonResponse } from '@/test/fixtures'
import { useCreateLesson } from './mutations'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const rangeKey = queryKeys.lessons.range('2026-08-31T22:00:00Z', '2026-09-07T22:00:00Z')
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderCreateLesson() {
  const queryClient = testQueryClient()
  queryClient.setQueryData(rangeKey, [])
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  const Wrapper = queryWrapper(queryClient)

  return { ...renderHook(() => useCreateLesson(), { wrapper: Wrapper }), queryClient }
}

describe('useCreateLesson', () => {
  it('refreshes the calendar and finances: a past lesson is already earned', async () => {
    server.use(http.post('*/api/lessons', () => dataResponse(lessonResponse(), { status: 201 })))
    const { result, queryClient } = renderCreateLesson()

    await result.current.mutateAsync({
      scheduledStart: '2026-09-01T10:00:00Z',
      durationMinutes: 60,
    })

    expect(queryClient.getQueryState(rangeKey)?.isInvalidated).toBe(true)
    expect(financeKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([
      true,
      true,
    ])
  })
})
