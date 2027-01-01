import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'

import {
  getHomework,
  getHomeworks as getHomeworksRequest,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import type { HomeworkStatus } from '../model/types'
import { toHomework, toHomeworkSummary } from '../model/mapper'

type GetHomeworksOptions = {
  workspaceId?: string
  status?: HomeworkStatus
  page?: number
  size?: number
}

export function useHomeworks(options: GetHomeworksOptions = {}) {
  return useQuery({
    ...queryOptions({
      queryKey: queryKeys.homework.list(options),
      queryFn: async ({ signal }) => {
        const { data, error } = await getHomeworksRequest({
          query: {
            workspaceId: options.workspaceId,
            status: options.status,
            page: options.page ?? 0,
            size: options.size ?? 20,
          },
          signal,
          ...skipErrorToast, // if handled locally
        })

        if (error) {
          throw error
        }

        return {
          ...data.data,
          content: data.data.content.map(toHomeworkSummary),
        }
      },
    }),
    placeholderData: keepPreviousData,
  })
}

export function homeworkQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.homework.detail(id),
    queryFn: async ({ signal }) => {
      const {
        data: { data },
      } = await getHomework({
        path: { homework_id: id },
        signal,
        throwOnError: true,
        ...skipErrorToast,
      })
      return toHomework(data)
    },
  })
}
