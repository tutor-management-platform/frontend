import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { queryKeys } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { UUID } from '@/test/fixtures'
import { useDeleteLesson } from './mutations'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const rangeKey = queryKeys.lessons.range('2026-08-31T22:00:00Z', '2026-09-07T22:00:00Z')
const detailKey = queryKeys.lessons.detail(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderDeleteLesson() {
  const queryClient = testQueryClient()
  queryClient.setQueryData(rangeKey, [])
  queryClient.setQueryData(detailKey, {})
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  const Wrapper = queryWrapper(queryClient)

  return { ...renderHook(() => useDeleteLesson(UUID.lesson), { wrapper: Wrapper }), queryClient }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useDeleteLesson', () => {
  it('deletes the lesson', async () => {
    let deleted: unknown
    server.use(
      http.delete('*/api/v1/lessons/:lessonId', ({ params }) => {
        deleted = params.lessonId
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { result } = renderDeleteLesson()

    await result.current.mutateAsync(undefined)

    expect(deleted).toBe(UUID.lesson)
  })

  it('refreshes the calendar, the lesson details and the finances', async () => {
    server.use(
      http.delete('*/api/v1/lessons/:lessonId', () => new HttpResponse(null, { status: 204 })),
    )
    const { result, queryClient } = renderDeleteLesson()

    await result.current.mutateAsync(undefined)

    await waitFor(() =>
      expect(
        [rangeKey, detailKey, ...financeKeys].map(
          (key) => queryClient.getQueryState(key)?.isInvalidated,
        ),
      ).toEqual([true, true, true, true]),
    )
  })

  it('refreshes the details of a lesson that is gone so they show it', async () => {
    server.use(
      http.delete('*/api/v1/lessons/:lessonId', () =>
        HttpResponse.json({ message: 'Lesson not found' }, { status: 404 }),
      ),
    )
    const { result, queryClient } = renderDeleteLesson()

    await expect(result.current.mutateAsync(undefined)).rejects.toThrow()

    expect(toast.error).toHaveBeenCalledWith('Lesson not found')
    await waitFor(() => expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true))
  })
})
