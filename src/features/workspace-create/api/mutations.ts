import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateWorkspaceRequest } from '@/shared/api'
import { createWorkspace, queryKeys } from '@/shared/api'

// Errors surface via the global axios interceptor toast; success UX lives in
// the dialog (toast + close) through the mutation's returned promise.
export function useCreateWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateWorkspaceRequest) => createWorkspace({ body, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}
