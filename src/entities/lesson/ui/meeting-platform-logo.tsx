import { useTranslation } from 'react-i18next'
import type { MeetingPlatform } from '@/shared/api'
import { GoogleMeetMark, ZoomMark } from '@/shared/assets'

const MARKS = { GOOGLE_MEET: GoogleMeetMark, ZOOM: ZoomMark } satisfies Record<
  MeetingPlatform,
  unknown
>

export function MeetingPlatformLogo({
  platform,
  className,
  decorative,
}: {
  platform: MeetingPlatform
  className?: string
  decorative?: boolean
}) {
  const { t } = useTranslation()
  const Mark = MARKS[platform]
  return (
    <Mark
      className={className}
      label={decorative ? undefined : t(`schedule.meeting.platforms.${platform}`)}
    />
  )
}
