import { renderHook } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { queryKeys } from '@/shared/api'
import { dataResponse, datesTaken } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { UUID, lessonResponse, lessonSeriesResponse } from '@/test/fixtures'
import { useCreateLesson, useCreateLessonSeries } from './mutations'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const rangeKey = queryKeys.lessons.range('2026-08-31T22:00:00Z', '2026-09-07T22:00:00Z')
const financeKeys = [queryKeys.finance.balances, queryKeys.finance.monthly]
const dependentKeys = [...financeKeys, queryKeys.dashboard]

function renderCreateLesson() {
  const queryClient = testQueryClient()
  queryClient.setQueryData(rangeKey, [])
  for (const key of dependentKeys) queryClient.setQueryData(key, [])

  const Wrapper = queryWrapper(queryClient)

  return { ...renderHook(() => useCreateLesson(), { wrapper: Wrapper }), queryClient }
}

describe('useCreateLesson', () => {
  it('refreshes the calendar, finances and the dashboard: a past lesson is already earned', async () => {
    server.use(http.post('*/api/v1/lessons', () => dataResponse(lessonResponse(), { status: 201 })))
    const { result, queryClient } = renderCreateLesson()

    await result.current.mutateAsync({
      scheduledStart: '2026-09-01T10:00:00Z',
      durationMinutes: 60,
    })

    expect(queryClient.getQueryState(rangeKey)?.isInvalidated).toBe(true)
    for (const key of dependentKeys) {
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
    }
  })
})

describe('useCreateLessonSeries', () => {
  const request = {
    body: {
      durationMinutes: 60,
      weekdays: ['TU' as const],
      intervalWeeks: 1,
      startTime: '18:00',
      firstDate: '2026-09-01',
      lessonCount: 5,
    },
    skipConflicts: false,
  }

  function renderCreateSeries() {
    const queryClient = testQueryClient()
    const keys = [
      rangeKey,
      queryKeys.lessons.series,
      queryKeys.lessons.seriesDetail(UUID.otherSeries),
      ...dependentKeys,
    ]
    for (const key of keys) queryClient.setQueryData(key, [])
    const wrapper = queryWrapper(queryClient)
    return {
      ...renderHook(() => useCreateLessonSeries(), { wrapper }),
      invalidated: () => keys.map((key) => queryClient.getQueryState(key)?.isInvalidated),
    }
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('refreshes the calendar, every series and finances', async () => {
    server.use(
      http.post('*/api/v1/lessons/series', () =>
        dataResponse(lessonSeriesResponse(), { status: 201 }),
      ),
    )
    const { result, invalidated } = renderCreateSeries()

    await result.current.mutateAsync(request)

    expect(new Set(invalidated())).toEqual(new Set([true]))
  })

  it('leaves taken dates to the form and toasts any other error', async () => {
    server.use(
      http.post('*/api/v1/lessons/series', () => datesTaken('2026-09-08T16:00:00Z'), {
        once: true,
      }),
      http.post('*/api/v1/lessons/series', () =>
        HttpResponse.json(
          { status: 400, message: 'No such weekday', timestamp: '2026-09-01T10:00:00Z' },
          { status: 400 },
        ),
      ),
    )
    const { result, invalidated } = renderCreateSeries()

    await expect(result.current.mutateAsync(request)).rejects.toThrow()
    expect(toast.error).not.toHaveBeenCalled()
    await expect(result.current.mutateAsync(request)).rejects.toThrow()

    expect(toast.error).toHaveBeenCalledExactlyOnceWith('No such weekday')
    expect(new Set(invalidated())).toEqual(new Set([false]))
  })
})
