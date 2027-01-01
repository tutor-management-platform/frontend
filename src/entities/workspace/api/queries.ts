import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import {
  fetchAllPages,
  getMembers,
  getWorkspace,
  getWorkspaces,
  queryKeys,
  skipErrorToast,
} from '@/shared/api'
import type { WorkspaceStatus } from '../model/types'
import { toWorkspace, toWorkspaceMember, toWorkspaceSummary } from '../model/mapper'

// These queries own their error UI (page-level error / not-found states), so
// they opt out of the global axios error toast via the shared `skipErrorToast`.

// Exposed as `queryOptions` so route loaders can `ensureQueryData` the same query.
export function workspacesQueryOptions(page: number, status?: WorkspaceStatus) {
  return queryOptions({
    queryKey: queryKeys.workspaces.list(status, page),
    queryFn: async () => {
      const {
        data: { data },
      } = await getWorkspaces({
        query: { page, size: 20, status },
        throwOnError: true,
        ...skipErrorToast,
      })
      return { content: data.content.map(toWorkspaceSummary), totalPages: data.totalPages }
    },
  })
}

// Every workspace, for the fields that choose one and for finding a name by id.
export function allWorkspacesQueryOptions(status?: WorkspaceStatus) {
  return queryOptions({
    queryKey: queryKeys.workspaces.allPages(status),
    queryFn: async () => {
      const workspaces = await fetchAllPages((paging) =>
        getWorkspaces({ query: { ...paging, status }, throwOnError: true, ...skipErrorToast }),
      )
      return workspaces.map(toWorkspaceSummary)
    },
  })
}

export function workspaceQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.workspaces.detail(id),
    queryFn: async () => {
      const {
        data: { data },
      } = await getWorkspace({
        path: { workspace_id: id },
        throwOnError: true,
        ...skipErrorToast,
      })
      // A student gets another shape, which no screen shows.
      if (!('tutorId' in data)) throw new Error('Only a tutor can open this workspace')
      return toWorkspace(data)
    },
  })
}

// Keeps the current page on screen while the next page or filter loads.
export function useWorkspaces(page: number, status?: WorkspaceStatus) {
  return useQuery({ ...workspacesQueryOptions(page, status), placeholderData: keepPreviousData })
}

export function useAllWorkspaces(status?: WorkspaceStatus) {
  return useQuery(allWorkspacesQueryOptions(status))
}

// The choices of a form: active workspaces, and the archived one it already has.
export function useWorkspaceOptions(currentId?: string) {
  const { data = [] } = useAllWorkspaces()
  return data.filter((workspace) => workspace.status === 'ACTIVE' || workspace.id === currentId)
}

export function useWorkspace(id: string) {
  return useQuery(workspaceQueryOptions(id))
}

export function workspaceMembersQueryOptions(workspaceId: string) {
  return queryOptions({
    queryKey: queryKeys.workspaces.members(workspaceId),
    queryFn: async () => {
      const {
        data: { data },
      } = await getMembers({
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
