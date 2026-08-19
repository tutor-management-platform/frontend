import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AddStudentRequest } from '@/shared/api'
import { addStudent as addStudentRequest, queryKeys } from '@/shared/api'

export function useAddStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: AddStudentRequest) =>
      addStudentRequest({ body, throwOnError: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.students.all })
    },
  })
}
