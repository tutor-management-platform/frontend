import { LinkIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { describeMeetingUrl } from '../model/meeting'
import { MeetingPlatformLogo } from './meeting-platform-logo'

export function MeetingLabel({ url, icon }: { url: string; icon?: boolean }) {
  const { t } = useTranslation()
  const description = describeMeetingUrl(url)

  return (
    <>
      {icon &&
        (description.kind === 'platform' ? (
          <MeetingPlatformLogo
            platform={description.platform}
            decorative
            className="size-4 shrink-0"
          />
        ) : (
          <LinkIcon aria-hidden className="text-muted-foreground size-4 shrink-0" />
        ))}
      <span className={description.detail ? 'shrink-0' : 'min-w-0 truncate'}>
        {description.kind === 'platform'
          ? t(`schedule.meeting.platforms.${description.platform}`)
          : description.label}
      </span>
      {description.detail && (
        <span className="text-muted-foreground min-w-0 truncate">{description.detail}</span>
      )}
    </>
  )
}
