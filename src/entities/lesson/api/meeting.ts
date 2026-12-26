import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { MeetingPlatform, MeetingResponse } from '@/shared/api'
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

// The generated meeting travels with the lesson only while the field still holds
// its link: a typed or replaced link saves without a platform or meeting id.
export function useMeetingLink() {
  const createMeetingMutation = useCreateMeeting()
  const [meeting, setMeeting] = useState<MeetingResponse | null>(null)
  const sessionRef = useRef(0)

  const generate = async (platform: MeetingPlatform) => {
    const session = sessionRef.current
    try {
      const generated = await createMeetingMutation.mutateAsync(platform)
      if (session !== sessionRef.current) return undefined
      setMeeting(generated)
      return generated
    } catch {
      // toasted by the mutation's onError
      return undefined
    }
  }

  const meetingFor = (meetingUrl: string) =>
    meeting && meeting.meetingUrl === meetingUrl
      ? { meetingPlatform: meeting.meetingPlatform, meetingId: meeting.meetingId }
      : {}

  const reset = () => {
    sessionRef.current += 1
    setMeeting(null)
    createMeetingMutation.reset()
  }

  const pending = (createMeetingMutation.isPending && createMeetingMutation.variables) || null

  return { generate, pending, meetingFor, reset }
}
