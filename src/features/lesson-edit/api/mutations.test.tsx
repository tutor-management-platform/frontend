import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { queryKeys } from '@/shared/api'
import { dataResponse, datesTaken } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { useUpdateLesson } from './mutations'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const rangeKey = queryKeys.lessons.range('2026-08-31T22:00:00Z', '2026-09-07T22:00:00Z')
const detailKey = queryKeys.lessons.detail(UUID.lesson)
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]

function renderUpdateLesson() {
  const queryClient = testQueryClient()
  queryClient.setQueryData(rangeKey, [])
  queryClient.setQueryData(detailKey, {})
  for (const key of financeKeys) queryClient.setQueryData(key, [])

  const Wrapper = queryWrapper(queryClient)

  return { ...renderHook(() => useUpdateLesson(UUID.lesson), { wrapper: Wrapper }), queryClient }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useUpdateLesson', () => {
  it('patches the lesson with the body as given', async () => {
    let sent: unknown
    server.use(
      http.patch('*/api/v1/lessons/:lessonId', async ({ request, params }) => {
        expect(params.lessonId).toBe(UUID.lesson)
        sent = await request.json()
        return dataResponse(lessonResponse({ title: 'Past perfect' }))
      }),
    )
    const { result } = renderUpdateLesson()

    await result.current.mutateAsync({ title: 'Past perfect', description: null })

    expect(sent).toEqual({ title: 'Past perfect', description: null })
  })

  it('refreshes the calendar, the lesson details and the finances', async () => {
    server.use(http.patch('*/api/v1/lessons/:lessonId', () => dataResponse(lessonResponse())))
    const { result, queryClient } = renderUpdateLesson()

    await result.current.mutateAsync({ price: 150 })

    expect(
      [rangeKey, detailKey, ...financeKeys].map(
        (key) => queryClient.getQueryState(key)?.isInvalidated,
      ),
    ).toEqual([true, true, true, true])
  })

  it('refreshes the details of a lesson that is gone so they show it', async () => {
    server.use(
      http.patch('*/api/v1/lessons/:lessonId', () =>
        HttpResponse.json({ message: 'Lesson not found' }, { status: 404 }),
      ),
    )
    const { result, queryClient } = renderUpdateLesson()

    await expect(result.current.mutateAsync({ title: 'Past perfect' })).rejects.toThrow()

    expect(toast.error).toHaveBeenCalledWith('Lesson not found')
    await waitFor(() => expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true))
  })

  it('keeps the cache on other failures', async () => {
    server.use(
      http.patch('*/api/v1/lessons/:lessonId', () =>
        HttpResponse.json({ message: 'Server is down' }, { status: 500 }),
      ),
    )
    const { result, queryClient } = renderUpdateLesson()

    await expect(result.current.mutateAsync({ title: 'Past perfect' })).rejects.toThrow()

    expect(toast.error).toHaveBeenCalledWith('Server is down')
    expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(false)
  })

  it('leaves the taken dates of a series to the dialog', async () => {
    server.use(http.patch('*/api/v1/lessons/:lessonId', () => datesTaken('2026-09-08T16:00:00Z')))
    const { result } = renderUpdateLesson()

    await expect(
      result.current.mutateAsync({ title: 'Past perfect', scope: 'following' }),
    ).rejects.toThrow()

    expect(toast.error).not.toHaveBeenCalled()
  })
})
