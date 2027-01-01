import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { deleteWorkspace, isNotFoundError, queryKeys, skipErrorToast } from '@/shared/api'

export function useDeleteWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const { t } = useTranslation()

  // The page of the workspace still reads it, so its own queries go only after the
  // list is open. The lists go first, or they would show it from the cache; a list
  // that is on the screen already loads again.
  const leave = async () => {
    void queryClient.resetQueries({
      queryKey: queryKeys.workspaces.all,
      predicate: ({ queryKey }) => queryKey[1] !== workspaceId,
    })
    void queryClient.invalidateQueries({ queryKey: queryKeys.lessons.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.homework.all })
    // The answer may come after the tutor has opened another page.
    if (router.state.location.pathname === `/workspaces/${workspaceId}`) {
      await router.navigate({ to: '/workspaces', search: { page: 0 } })
    }
    queryClient.removeQueries({ queryKey: queryKeys.workspaces.detail(workspaceId) })
  }

  return useMutation({
    mutationFn: () =>
      deleteWorkspace({
        path: { workspace_id: workspaceId },
        throwOnError: true,
        ...skipErrorToast,
      }),
    onSuccess: async () => {
      toast.success(t('workspaces.delete.success'))
      await leave()
    },
    onError: async (error) => {
      if (isNotFoundError(error)) {
        await leave()
        return
      }
      toast.error(t('workspaces.delete.failed'))
      // A lesson may have started meanwhile: the new numbers say so in the dialog.
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces.deletion(workspaceId) })
    },
  })
}
