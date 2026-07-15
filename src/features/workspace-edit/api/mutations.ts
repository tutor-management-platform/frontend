import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateWorkspaceRequest } from '@/shared/api'
// `update` = PATCH /api/workspaces/{id} (collision-suffixed generated names).
import { update as updateWorkspaceRequest, queryKeys } from '@/shared/api'

export function useUpdateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateWorkspaceRequest) =>
      updateWorkspaceRequest({ path: { id: workspaceId }, body, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}
