import { useTranslation } from 'react-i18next'
import { GoogleMark } from '@/shared/assets'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui'
import { googleAuthUrl, type OAuthRole } from '../model/oauth'

// Full-page navigation (rendered as an anchor): the backend redirects the browser
// to Google and back, so a client-side <Link> would not work here. The prop is
// `userRole` (not `role`) to stay clear of the ARIA `role` attribute.
export function GoogleAuthButton({
  userRole,
  className,
}: {
  userRole?: OAuthRole
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <Button
      variant="outline"
      className={cn('w-full', className)}
      nativeButton={false}
      render={
        <a href={googleAuthUrl(userRole)}>
          <GoogleMark />
          {t('auth.google.button')}
        </a>
      }
    />
  )
}
