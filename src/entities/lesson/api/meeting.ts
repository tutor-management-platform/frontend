import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { MeetingResponse } from '@/shared/api'
import { createMeeting, isConflictError, queryKeys, skipErrorToast } from '@/shared/api'

export function useCreateMeeting() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data } = await createMeeting({ throwOnError: true, ...skipErrorToast })
      return data
    },
    onError: (error) => {
      if (isConflictError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.integrations.all })
        toast.error(t('schedule.create.meet.needsAccess'))
      } else if (isAxiosError(error) && error.response?.status === 429) {
        toast.error(t('schedule.create.meet.tooMany'))
      } else {
        toast.error(t('schedule.create.meet.failed'))
      }
    },
  })
}

export function useMeetingLink() {
  const createMeetingMutation = useCreateMeeting()
  const [meeting, setMeeting] = useState<MeetingResponse | null>(null)
  const sessionRef = useRef(0)

  const generate = async () => {
    const session = sessionRef.current
    try {
      const generated = await createMeetingMutation.mutateAsync()
      if (session !== sessionRef.current) return undefined
      setMeeting(generated)
      return generated.meetingUrl
    } catch {
      // toasted by the mutation's onError
      return undefined
    }
  }

  const spaceFor = (meetingUrl: string) =>
    meeting && meeting.meetingUrl === meetingUrl ? meeting.googleMeetSpace : undefined

  const reset = () => {
    sessionRef.current += 1
    setMeeting(null)
    createMeetingMutation.reset()
  }

  return { generate, pending: createMeetingMutation.isPending, spaceFor, reset }
}
