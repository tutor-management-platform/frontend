import { useMutation, useQueryClient } from '@tanstack/react-query'
import { handleApiError, queryKeys, removeMember, skipErrorToast } from '@/shared/api'

// The dialog owns the success toast; errors are toasted once here. The list is
// refetched either way, so a student removed elsewhere disappears too.
export function useRemoveMember(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (tutorStudentId: string) => {
      await removeMember({
        path: { workspace_id: workspaceId, tutor_student_id: tutorStudentId },
        throwOnError: true,
        ...skipErrorToast,
      })
    },
    onError: handleApiError,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.members(workspaceId) }),
  })
}
