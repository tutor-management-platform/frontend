import { useQuery } from '@tanstack/react-query'
import { googleSignup, queryKeys, skipErrorToast } from '@/shared/api'

// The Google profile the backend holds while the visitor picks a role. A 401
// means there is none (never started, or it expired after ten minutes).
export function useGoogleSignup() {
  return useQuery({
    queryKey: queryKeys.googleSignup,
    queryFn: async () => {
      const {
        data: { data },
      } = await googleSignup({ throwOnError: true, ...skipErrorToast })
      return data
    },
    retry: false,
  })
}
