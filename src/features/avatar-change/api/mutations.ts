import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toUser, type User } from '@/entities/user'
import {
  confirmAvatarUpload,
  deleteAvatar,
  handleApiError,
  queryKeys,
  reserveAvatarUpload,
  skipErrorToast,
  uploadToPresignedUrl,
} from '@/shared/api'

// Reserve a key, put the bytes straight into storage, then confirm the key so
// the backend swaps the avatar. The confirmed profile replaces the session.
export function useUploadAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const {
        data: { data: upload },
      } = await reserveAvatarUpload({
        body: { mimeType: file.type, fileSizeBytes: file.size },
        throwOnError: true,
        ...skipErrorToast,
      })
      await uploadToPresignedUrl({ url: upload.url, file, headers: upload.requiredHeaders })
      const {
        data: { data },
      } = await confirmAvatarUpload({
        body: { key: upload.key },
        throwOnError: true,
        ...skipErrorToast,
      })
      return toUser(data)
    },
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.session, user)
    },
    onError: handleApiError,
  })
}

export function useRemoveAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteAvatar({ throwOnError: true, ...skipErrorToast }),
    onSuccess: () => {
      queryClient.setQueryData<User>(queryKeys.session, (user) =>
        user ? { ...user, avatarUrl: undefined } : user,
      )
    },
    onError: handleApiError,
  })
}
