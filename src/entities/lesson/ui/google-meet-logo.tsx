import { useTranslation } from 'react-i18next'
import { GoogleMeetMark } from '@/shared/assets'

export function GoogleMeetLogo({ className }: { className?: string }) {
  const { t } = useTranslation()
  return <GoogleMeetMark className={className} label={t('schedule.meeting.googleMeet')} />
}
