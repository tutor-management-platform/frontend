import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toWorkspaceMember } from '@/entities/workspace'
import { addMember, queryKeys, skipErrorToast } from '@/shared/api'

// The dialog says what went wrong in plain words; the global toast is skipped.
async function addMembership(workspaceId: string, tutorStudentId: string) {
  const {
    data: { data },
  } = await addMember({
    path: { workspace_id: workspaceId },
    body: { tutorStudentId },
    throwOnError: true,
    ...skipErrorToast,
  })
  return toWorkspaceMember(data)
}

export function useAddRosterStudent(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tutorStudentId: string) => addMembership(workspaceId, tutorStudentId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.members(workspaceId) }),
  })
}
