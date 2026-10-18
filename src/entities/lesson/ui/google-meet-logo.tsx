import { useTranslation } from 'react-i18next'
import { GoogleMeetMark } from '@/shared/assets'

export function GoogleMeetLogo({
  className,
  decorative,
}: {
  className?: string
  decorative?: boolean
}) {
  const { t } = useTranslation()
  return <GoogleMeetMark className={className} label={decorative ? undefined : t('schedule.meeting.googleMeet')} />
}
