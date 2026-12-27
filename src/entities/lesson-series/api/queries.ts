import { queryOptions, useQuery } from '@tanstack/react-query'
import { getLessonSeries, listLessonSeries, queryKeys, skipErrorToast } from '@/shared/api'
import { toLessonSeries } from '../model/mapper'

// The page and the details sheet render their own error states, so the toast
// is skipped.
export function lessonSeriesListQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.lessons.series,
    queryFn: async () => {
      const {
        data: { data },
      } = await listLessonSeries({ throwOnError: true, ...skipErrorToast })
      return data.map(toLessonSeries)
    },
    staleTime: 30_000,
  })
}

export function useLessonSeriesList() {
  return useQuery(lessonSeriesListQueryOptions())
}

export function lessonSeriesQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.lessons.seriesDetail(id),
    queryFn: async () => {
      const {
        data: { data },
      } = await getLessonSeries({
        path: { series_id: id },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toLessonSeries(data)
    },
    staleTime: 30_000,
  })
}

export function useLessonSeries(id: string) {
  return useQuery(lessonSeriesQueryOptions(id))
}
