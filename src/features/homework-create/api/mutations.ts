import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { createHomework, queryKeys } from '@/shared/api'

export function useCreateHomework() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Parameters<typeof createHomework>[0]['body']) => {
      const { data: response, error } = await createHomework({ body: data })
      if (error) throw error
      return response
    },
    onSuccess: () => {
      toast.success('Homework assigned successfully')
      void queryClient.invalidateQueries({ queryKey: queryKeys.homework.all })
    },
  })
}
