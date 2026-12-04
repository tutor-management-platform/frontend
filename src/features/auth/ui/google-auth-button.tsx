import { useTranslation } from 'react-i18next'
import type { UserRole } from '@/entities/user'
import { GoogleMark } from '@/shared/assets'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui'
import { googleAuthUrl } from '../model/oauth'

// Full-page navigation (rendered as an anchor): the backend redirects the browser
// to Google and back, so a client-side <Link> would not work here.
export function GoogleAuthButton({
  className,
  signUpAs,
}: {
  className?: string
  signUpAs?: UserRole
}) {
  const { t } = useTranslation()
  return (
    <Button
      variant="outline"
      className={cn('w-full', className)}
      nativeButton={false}
      render={
        <a href={googleAuthUrl(signUpAs)}>
          <GoogleMark />
          {t('auth.google.button')}
        </a>
      }
    />
  )
}
