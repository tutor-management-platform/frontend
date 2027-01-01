import { useQuery } from '@tanstack/react-query'
import { countUpcomingLessons, queryKeys, skipErrorToast } from '@/shared/api'

// Asked again on every open: the tutor confirms a deletion by this number.
export function useUpcomingLessonsCount(workspaceId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.lessons.upcomingCount(workspaceId),
    queryFn: async () => {
      const {
        data: { data },
      } = await countUpcomingLessons({
        path: { workspace_id: workspaceId },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data.count
    },
    enabled,
    staleTime: 0,
  })
}
