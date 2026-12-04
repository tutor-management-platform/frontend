import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { getMembers, getWorkspace, getWorkspaces, queryKeys, skipErrorToast } from '@/shared/api'
import type { WorkspaceStatus } from '../model/types'
import { toWorkspace, toWorkspaceMember, toWorkspaceSummary } from '../model/mapper'

// These queries own their error UI (page-level error / not-found states), so
// they opt out of the global axios error toast via the shared `skipErrorToast`.

// Exposed as `queryOptions` so route loaders can `ensureQueryData` the same query.
export function workspacesQueryOptions(status?: WorkspaceStatus) {
  return queryOptions({
    queryKey: queryKeys.workspaces.list(status),
    queryFn: async () => {
      const { data } = await getWorkspaces({
        query: status ? { status } : undefined,
        throwOnError: true,
        ...skipErrorToast,
      })
      // The list endpoint returns a paginated wrapper, not a bare array.
      return data.content.map(toWorkspaceSummary)
    },
  })
}

export function workspaceQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.workspaces.detail(id),
    queryFn: async () => {
      const { data } = await getWorkspace({
        path: { workspace_id: id },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toWorkspace(data)
    },
  })
}

// Keeps the current list on screen while another status filter loads.
export function useWorkspaces(status?: WorkspaceStatus) {
  return useQuery({ ...workspacesQueryOptions(status), placeholderData: keepPreviousData })
}

export function useWorkspace(id: string) {
  return useQuery(workspaceQueryOptions(id))
}

export function workspaceMembersQueryOptions(workspaceId: string) {
  return queryOptions({
    queryKey: queryKeys.workspaces.members(workspaceId),
    queryFn: async () => {
      const { data } = await getMembers({
        path: { workspace_id: workspaceId },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data.map(toWorkspaceMember)
    },
  })
}

export function useWorkspaceMembers(workspaceId: string) {
  return useQuery(workspaceMembersQueryOptions(workspaceId))
}
