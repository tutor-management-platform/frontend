import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { MeetingPlatform } from '@/shared/api'
import { createMeeting, isConflictError, queryKeys, skipErrorToast } from '@/shared/api'

export function useCreateMeeting() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (platform: MeetingPlatform) => {
      const {
        data: { data },
      } = await createMeeting({
        body: { platform },
        throwOnError: true,
        ...skipErrorToast,
      })
      return data
    },
    onError: (error, platform) => {
      const name = t(`schedule.meeting.platforms.${platform}`)
      if (isConflictError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.integrations.all })
        toast.error(t('schedule.create.meet.needsAccess', { name }))
      } else if (isAxiosError(error) && error.response?.status === 429) {
        toast.error(t('schedule.create.meet.tooMany'))
      } else {
        toast.error(t('schedule.create.meet.failed', { name }))
      }
    },
  })
}

// A link that arrives after `reset` belongs to a form that was closed, so it is dropped.
export function useMeetingLink() {
  const createMeetingMutation = useCreateMeeting()
  const sessionRef = useRef(0)

  const generate = async (platform: MeetingPlatform) => {
    const session = sessionRef.current
    try {
      const generated = await createMeetingMutation.mutateAsync(platform)
      if (session !== sessionRef.current) return undefined
      return generated
    } catch {
      // toasted by the mutation's onError
      return undefined
    }
  }

  const reset = () => {
    sessionRef.current += 1
    createMeetingMutation.reset()
  }

  const pending = (createMeetingMutation.isPending && createMeetingMutation.variables) || null

  return { generate, pending, reset }
}
