import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateWorkspaceRequest } from '@/shared/api'
import { queryKeys, updateWorkspace } from '@/shared/api'

export function useUpdateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateWorkspaceRequest) =>
      updateWorkspace({ path: { workspace_id: workspaceId }, body, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}
