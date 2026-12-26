import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'

import {
  getMaterials as getMaterialsRequest,
  getWorkspaceMaterials as getWorkspaceMaterialsRequest,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import { toAttachedMaterial, toMaterialFromSummary } from '../model/mapper'

interface GetMaterialsOptions {
  categoryId?: string
  page?: number
  size?: number
  enabled?: boolean
}

export function useMaterials(options: GetMaterialsOptions = {}) {
  return useQuery({
    enabled: options.enabled ?? true,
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
          ...skipErrorToast,
        })

        if (error) {
          throw error
        }

        return {
          ...data.data,
          content: data.data.content.map(toMaterialFromSummary),
        }
      },
    }),
    placeholderData: keepPreviousData,
  })
}

interface GetWorkspaceMaterialsOptions {
  workspaceId: string
  page?: number
  size?: number
}

export function useWorkspaceMaterials({ workspaceId, page, size }: GetWorkspaceMaterialsOptions) {
  return useQuery({
    ...queryOptions({
      queryKey: queryKeys.workspaceMaterials.list(workspaceId, page),
      queryFn: async ({ signal }) => {
        const { data, error } = await getWorkspaceMaterialsRequest({
          path: { workspace_id: workspaceId },
          query: { page: page ?? 0, size: size ?? 10 },
          signal,
          ...skipErrorToast,
        })

        if (error) {
          throw error
        }

        return {
          ...data.data,
          content: data.data.content.map(toAttachedMaterial),
        }
      },
    }),
    placeholderData: keepPreviousData,
  })
}
