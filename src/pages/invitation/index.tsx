import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useInvitationPreview } from '@/entities/invitation'
import type { InvitationPreview } from '@/entities/invitation'
import { optionalSessionQueryOptions } from '@/entities/user'
import type { User } from '@/entities/user'
import { GoogleAuthButton, useLogout } from '@/features/auth'
import { useAcceptInvitation, useDeclineInvitation } from '@/features/invitation-respond'
import { isNotFoundError } from '@/shared/api'
import { deviceTimezone, formatDate, initialsOf, pendingInvitation } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FieldSeparator,
  Spinner,
} from '@/shared/ui'

interface InvitationPageProps {
  token: string
  decline?: boolean
}

export function InvitationPage({ token, decline = false }: InvitationPageProps) {
  const { t } = useTranslation()
  const preview = useInvitationPreview(token)
  const session = useQuery(optionalSessionQueryOptions())
  const declineInvitation = useDeclineInvitation(token)

  if (preview.isPending || session.isPending) {
    return (
      <Shell>
        <div
          role="status"
          className="text-muted-foreground flex items-center justify-center gap-3 p-6"
        >
          <Spinner className="size-5" />
          <span>{t('invitation.loading')}</span>
        </div>
      </Shell>
    )
  }
  if (preview.isError) {
    return isNotFoundError(preview.error) ? (
      <Notice
        title={t('invitation.invalid.title')}
        description={t('invitation.invalid.description')}
      />
    ) : (
      <Notice title={t('invitation.failed')} />
    )
  }

  const invitation = preview.data
  if (declineInvitation.isSuccess) {
    return (
      <Notice
        title={t('invitation.declined.title')}
        description={t('invitation.declined.description')}
      />
    )
  }
  if (invitation.status !== 'PENDING') {
    return (
      <Notice
        title={t('invitation.closed.title')}
        description={t('invitation.closed.description')}
      />
    )
  }
  if (invitation.expired) {
    return (
      <Notice
        title={t('invitation.expired.title')}
        description={t('invitation.expired.description', { tutor: invitation.tutorName })}
      />
    )
  }

  const declineNow = () =>
    declineInvitation.mutate(undefined, { onSuccess: () => pendingInvitation.forget() })

  if (decline) {
    return (
      <Shell>
        <CardHeader>
          <CardTitle>{t('invitation.declineConfirm.title')}</CardTitle>
          <CardDescription>
            {t('invitation.declineConfirm.description', {
              tutor: invitation.tutorName,
              email: invitation.email,
            })}
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button
            variant="destructive"
            className="w-full"
            disabled={declineInvitation.isPending}
            onClick={declineNow}
          >
            {declineInvitation.isPending && <Spinner data-icon="inline-start" />}
            {t('invitation.declineConfirm.submit')}
          </Button>
        </CardFooter>
      </Shell>
    )
  }

  const user = session.data ?? null
  return (
    <Shell avatar={<TutorAvatar invitation={invitation} />}>
      <Invitation invitation={invitation} />
      {user === null ? (
        <SignedOut token={token} invitation={invitation} />
      ) : user.role === 'STUDENT' && sameEmail(user.email, invitation.email) ? (
        <Respond token={token} invitation={invitation} />
      ) : (
        <Mismatch token={token} invitation={invitation} user={user} />
      )}
    </Shell>
  )
}

function sameEmail(left: string, right: string) {
  return left.toLowerCase() === right.toLowerCase()
}

function Shell({ children, avatar }: { children: ReactNode; avatar?: ReactNode }) {
  return (
    <div className="bg-background flex min-h-svh items-center justify-center p-4">
      <div className="relative w-full max-w-md">
        {avatar && (
          <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
            {avatar}
          </div>
        )}
        <Card className={cn('w-full', avatar && 'pt-14')}>{children}</Card>
      </div>
    </div>
  )
}

function Notice({ title, description }: { title: string; description?: string }) {
  return (
    <Shell>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
    </Shell>
  )
}

function TutorAvatar({ invitation }: { invitation: InvitationPreview }) {
  return (
    <Avatar className="ring-background size-20 ring-4">
      {invitation.tutorPhotoUrl && <AvatarImage src={invitation.tutorPhotoUrl} alt="" />}
      <AvatarFallback className="text-xl">{initialsOf(invitation.tutorName)}</AvatarFallback>
    </Avatar>
  )
}

function Invitation({ invitation }: { invitation: InvitationPreview }) {
  const { t, i18n } = useTranslation()
  const expires = formatDate(invitation.expiresAt, deviceTimezone(), i18n.language, {
    dateStyle: 'long',
  })
  return (
    <CardHeader className="items-center gap-1.5 text-center">
      <CardTitle className="text-lg">
        {t('invitation.heading', { tutor: invitation.tutorName })}
      </CardTitle>
      <p className="text-muted-foreground text-xs">{t('invitation.expires', { date: expires })}</p>
    </CardHeader>
  )
}

function DeclineLink({ token }: { token: string }) {
  const { t } = useTranslation()
  return (
    <Link
      to="/invitations/$token"
      params={{ token }}
      search={{ decline: true }}
      className={cn(buttonVariants({ variant: 'ghost' }), 'w-full')}
    >
      {t('invitation.decline')}
    </Link>
  )
}

function SignedOut({ token, invitation }: { token: string; invitation: InvitationPreview }) {
  const { t } = useTranslation()

  useEffect(() => {
    pendingInvitation.remember(token)
  }, [token])

  return (
    <CardContent className="flex flex-col gap-3">
      <p className="text-muted-foreground text-center text-sm">
        {t('invitation.signedOut', { email: invitation.email })}
      </p>
      <GoogleAuthButton signUpAs="STUDENT" />
      <FieldSeparator>{t('auth.google.divider')}</FieldSeparator>
      <Link
        to="/register"
        search={{ email: invitation.email, role: 'STUDENT' }}
        className={cn(buttonVariants(), 'w-full')}
      >
        {t('invitation.register')}
      </Link>
      <Link to="/login" className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}>
        {t('invitation.login')}
      </Link>
      <DeclineLink token={token} />
    </CardContent>
  )
}

function Respond({ token, invitation }: { token: string; invitation: InvitationPreview }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const accept = useAcceptInvitation(token)

  return (
    <CardFooter className="flex flex-col gap-2">
      <Button
        className="w-full"
        disabled={accept.isPending}
        onClick={() =>
          accept.mutate(undefined, {
            onSuccess: async () => {
              pendingInvitation.forget()
              toast.success(t('invitation.accepted', { tutor: invitation.tutorName }))
              await navigate({ to: '/' })
            },
          })
        }
      >
        {accept.isPending && <Spinner data-icon="inline-start" />}
        {t('invitation.accept')}
      </Button>
      <DeclineLink token={token} />
    </CardFooter>
  )
}

function Mismatch({
  token,
  invitation,
  user,
}: {
  token: string
  invitation: InvitationPreview
  user: User
}) {
  const { t } = useTranslation()
  const logout = useLogout()

  return (
    <CardContent className="flex flex-col gap-3 text-center">
      <p className="font-medium">{t('invitation.mismatch.title')}</p>
      <p className="text-muted-foreground text-sm">
        {t('invitation.mismatch.description', { email: invitation.email, current: user.email })}
      </p>
      <Button
        variant="outline"
        disabled={logout.isPending}
        onClick={() => {
          pendingInvitation.remember(token)
          logout.mutate()
        }}
      >
        {logout.isPending && <Spinner data-icon="inline-start" />}
        {t('invitation.mismatch.logout')}
      </Button>
    </CardContent>
  )
}
