import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { updateHomework, queryKeys } from '@/shared/api'

export function useEditHomework() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Parameters<typeof updateHomework>[0]) => {
      const { data: response, error } = await updateHomework(data)
      if (error) throw error
      return response
    },
    onSuccess: () => {
      toast.success('Homework updated successfully')
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.all })
    },
  })
}
