import { useMutation } from '@tanstack/react-query'
import { deactivateMe, handleApiError, skipErrorToast } from '@/shared/api'

export function useDeactivateAccount() {
  return useMutation({
    mutationFn: () => deactivateMe({ throwOnError: true, ...skipErrorToast }),
    onError: handleApiError,
  })
}
