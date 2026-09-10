import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'

import { getMaterials as getMaterialsRequest, queryKeys, skipErrorToast } from '@/shared/api'
import { toMaterialFromSummary } from '../model/mapper'

interface GetMaterialsOptions {
  categoryId?: string
  page?: number
  size?: number
}

export function useMaterials(options: GetMaterialsOptions = {}) {
  return useQuery({
    ...queryOptions({
      queryKey: queryKeys.materials.list(options.categoryId, options.page),
      queryFn: async ({ signal }) => {
        const { data, error } = await getMaterialsRequest({
          query: {
            categoryId: options.categoryId,
            page: options.page ?? 0,
            size: options.size ?? 12,
          },
          signal,
          // The page owns its error state, so the global toast stays quiet.
          ...skipErrorToast,
        })

        if (error) {
          throw error
        }

        return {
          ...data,
          content: data.content.map(toMaterialFromSummary),
        }
      },
    }),
    placeholderData: keepPreviousData,
  })
}
