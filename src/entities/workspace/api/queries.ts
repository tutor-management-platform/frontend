import { queryOptions, useQuery } from '@tanstack/react-query'
// The backend spec has no operationIds yet, so hey-api emits collision-suffixed
// names (`getAll` = workspaces, `getAll1` = students, …). Alias to readable
// names here; nothing outside the entity sees them.
import {
  getAll as getWorkspacesRequest,
  getById as getWorkspaceRequest,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import type { WorkspaceStatus } from '../model/types'
import { toWorkspace, toWorkspaceSummary } from '../model/mapper'

// These queries own their error UI (page-level error / not-found states), so
// they opt out of the global axios error toast via the shared `skipErrorToast`.

// Exposed as `queryOptions` so route loaders can `ensureQueryData` the same query.
export function workspacesQueryOptions(status?: WorkspaceStatus) {
  return queryOptions({
    queryKey: queryKeys.workspaces.list(status),
    queryFn: async () => {
      const { data } = await getWorkspacesRequest({
        query: status ? { status } : undefined,
        throwOnError: true,
        ...skipErrorToast,
      })
      // The list endpoint returns a Spring Page wrapper, not a bare array.
      return (data.content ?? []).map(toWorkspaceSummary)
    },
  })
}

export function workspaceQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.workspaces.detail(id),
    queryFn: async () => {
      const { data } = await getWorkspaceRequest({
        path: { id },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toWorkspace(data)
    },
  })
}

export function useWorkspaces(status?: WorkspaceStatus) {
  return useQuery(workspacesQueryOptions(status))
}

export function useWorkspace(id: string) {
  return useQuery(workspaceQueryOptions(id))
}
