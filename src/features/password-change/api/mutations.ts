import { useMutation } from '@tanstack/react-query'
import { changePassword, skipErrorToast, type ChangePasswordRequest } from '@/shared/api'

// Errors are left to the form: a wrong current password (400) belongs on its
// field, not in a toast.
export function useChangePassword() {
  return useMutation({
    mutationFn: (body: ChangePasswordRequest) =>
      changePassword({ body, throwOnError: true, ...skipErrorToast }),
  })
}
