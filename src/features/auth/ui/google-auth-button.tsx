import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui'
import { googleAuthUrl, type OAuthRole } from '../model/oauth'

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.09 3.57-5.16 3.57-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.92l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.29a11.99 11.99 0 0 0 0 10.76l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.53 11.53 0 0 0 12 0 11.99 11.99 0 0 0 1.29 6.62l3.99 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  )
}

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
          <GoogleIcon />
          {t('auth.google.button')}
        </a>
      }
    />
  )
}
