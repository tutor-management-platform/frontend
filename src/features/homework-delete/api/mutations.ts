import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { deleteHomework, queryKeys } from '@/shared/api'

export function useDeleteHomework() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (homeworkId: string) => {
      const { error } = await deleteHomework({ path: { homework_id: homeworkId } })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Homework deleted')
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.all })
    },
  })
}
