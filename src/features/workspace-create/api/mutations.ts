import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateWorkspaceRequest } from '@/shared/api'
// `create` is the generated name for POST /api/workspaces (no operationIds in
// the backend spec yet) — aliased for readability.
import { create as createWorkspaceRequest, queryKeys } from '@/shared/api'

// Errors surface via the global axios interceptor toast; success UX lives in
// the dialog (toast + close) through the mutation's returned promise.
export function useCreateWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateWorkspaceRequest) =>
      createWorkspaceRequest({ body, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.all })
    },
  })
}
