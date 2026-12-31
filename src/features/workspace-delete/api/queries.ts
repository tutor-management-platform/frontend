import { useQuery } from '@tanstack/react-query'
import { getWorkspaceDeletion, queryKeys, skipErrorToast } from '@/shared/api'

// Asked again on every open: the tutor confirms a deletion by these numbers.
export function useWorkspaceDeletion(workspaceId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.workspaces.deletion(workspaceId),
    queryFn: async () => {
      const {
        data: { data },
      } = await getWorkspaceDeletion({
        path: { workspace_id: workspaceId },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data
    },
    enabled,
    staleTime: 0,
  })
}
