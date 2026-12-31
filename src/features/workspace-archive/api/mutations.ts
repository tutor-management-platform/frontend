import { useMutation, useQueryClient } from '@tanstack/react-query'
import { activateWorkspace, archiveWorkspace, queryKeys } from '@/shared/api'

// Both endpoints return 204 — refresh via invalidation, nothing to merge.
export function useArchiveWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      archiveWorkspace({ path: { workspace_id: workspaceId }, throwOnError: true }),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}

export function useActivateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      activateWorkspace({ path: { workspace_id: workspaceId }, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}
