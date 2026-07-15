import { useMutation, useQueryClient } from '@tanstack/react-query'
// `archive`/`activate` = PATCH /api/workspaces/{id}/… (collision-suffixed names).
import {
  activate as activateWorkspaceRequest,
  archive as archiveWorkspaceRequest,
  queryKeys,
} from '@/shared/api'

// Both endpoints return 204 — refresh via invalidation, nothing to merge.
export function useArchiveWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => archiveWorkspaceRequest({ path: { id: workspaceId }, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}

export function useActivateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => activateWorkspaceRequest({ path: { id: workspaceId }, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}
