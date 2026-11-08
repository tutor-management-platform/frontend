import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toWorkspaceMember } from '@/entities/workspace'
import { addMember, addStudent, queryKeys, skipErrorToast } from '@/shared/api'
import { AddMemberError, membershipFailure, rosterFailure } from '../model/errors'

// Errors are thrown as AddMemberError so the dialog can say what went wrong in
// plain words; the global toast is skipped.
async function addMembership(workspaceId: string, tutorStudentId: string) {
  try {
    const { data } = await addMember({
      path: { workspace_id: workspaceId },
      body: { tutorStudentId },
      throwOnError: true,
      ...skipErrorToast,
    })
    return toWorkspaceMember(data)
  } catch (error) {
    throw new AddMemberError(membershipFailure(error))
  }
}

export function useAddRosterStudent(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tutorStudentId: string) => addMembership(workspaceId, tutorStudentId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.members(workspaceId) }),
  })
}

// A student who is not on the roster yet joins it first. If the membership
// call then fails, the student stays on the roster and shows up in the list.
export function useAddStudentByEmail(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (email: string) => {
      let tutorStudentId: string
      try {
        const { data } = await addStudent({
          body: { email },
          throwOnError: true,
          ...skipErrorToast,
        })
        tutorStudentId = data.id
      } catch (error) {
        throw new AddMemberError(rosterFailure(error))
      }
      return addMembership(workspaceId, tutorStudentId)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.members(workspaceId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.students.all }),
      ]),
  })
}
