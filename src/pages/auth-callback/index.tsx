import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { sessionQueryOptions } from '@/entities/user'
import { signInLanding } from '@/features/auth'
import { Spinner } from '@/shared/ui'

// Landing pad for the backend's OAuth2 redirect. By the time the browser gets
// here the backend has either set the auth cookies (success) or appended
// ?error=... (failure) — this page only resolves the session and forwards the
// user, showing nothing but a brief spinner.
export function AuthCallbackPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const search: { error?: string } = useSearch({ strict: false })
  const oauthFailed = Boolean(search.error)

  const session = useQuery({ ...sessionQueryOptions(), enabled: !oauthFailed })
  const failed = oauthFailed || session.isError

  useEffect(() => {
    if (failed) {
      toast.error(t('auth.callback.failed'))
      void navigate({ to: '/login', replace: true })
    } else if (session.isSuccess) {
      void navigate({ ...signInLanding(), replace: true })
    }
  }, [failed, session.isSuccess, navigate, t])

  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <div role="status" className="flex items-center gap-3 text-muted-foreground">
        <Spinner className="size-5" />
        <span>{t('auth.callback.loading')}</span>
      </div>
    </div>
  )
}
