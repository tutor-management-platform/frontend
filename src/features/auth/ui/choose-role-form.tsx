import type { ComponentProps } from 'react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { handleApiError, isUnauthorizedError } from '@/shared/api'
import { cn } from '@/shared/lib/utils'
import { useEntranceVariants } from '@/shared/lib'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLegend,
  FieldSet,
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
  Skeleton,
  Spinner,
} from '@/shared/ui'
import { useCompleteGoogleSignup } from '../api/mutations'
import { useGoogleSignup } from '../api/queries'
import { USER_ROLES } from '../model/register-schema'
import { RolePicker } from './role-picker'

function GoogleAccount() {
  const signup = useGoogleSignup()

  if (!signup.data) {
    return (
      <Item variant="outline" aria-hidden>
        <ItemMedia>
          <Skeleton className="size-8 rounded-full" />
        </ItemMedia>
        <ItemContent className="gap-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-44" />
        </ItemContent>
      </Item>
    )
  }

  const { email, fullName, photoUrl } = signup.data
  return (
    <Item variant="outline">
      <ItemMedia>
        <Avatar>
          {photoUrl && <AvatarImage src={photoUrl} alt="" />}
          <AvatarFallback>{(fullName || email).charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent className="min-w-0">
        {fullName && <ItemTitle className="truncate">{fullName}</ItemTitle>}
        <ItemDescription className="truncate">{email}</ItemDescription>
      </ItemContent>
    </Item>
  )
}

export function ChooseRoleForm({ className, ...props }: ComponentProps<'div'>) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const signup = useGoogleSignup()
  const completeSignup = useCompleteGoogleSignup()
  const [role, setRole] = useState('')
  const { container, item } = useEntranceVariants()

  useEffect(() => {
    if (signup.isError) {
      toast.error(
        t(isUnauthorizedError(signup.error) ? 'auth.chooseRole.expired' : 'auth.callback.failed'),
      )
      void navigate({ to: '/login', replace: true })
    }
  }, [signup.isError, signup.error, navigate, t])

  const chosenRole = USER_ROLES.find((option) => option === role)

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <motion.div variants={container} initial="hidden" animate="visible">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl tracking-tight">{t('auth.chooseRole.title')}</CardTitle>
            <CardDescription>{t('auth.chooseRole.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (!chosenRole) return
                completeSignup.mutate(
                  { role: chosenRole },
                  {
                    onError: (error) => {
                      if (!isUnauthorizedError(error)) {
                        handleApiError(error)
                        return
                      }
                      toast.error(t('auth.chooseRole.expired'))
                      void navigate({ to: '/login', replace: true })
                    },
                  },
                )
              }}
            >
              <FieldGroup>
                <motion.div variants={item}>
                  <GoogleAccount />
                </motion.div>

                <motion.div variants={item}>
                  <FieldSet>
                    <FieldLegend variant="label">{t('auth.chooseRole.legend')}</FieldLegend>
                    <RolePicker value={role} onValueChange={setRole} />
                  </FieldSet>
                </motion.div>

                <motion.div variants={item}>
                  <Field>
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={!chosenRole || !signup.data || completeSignup.isPending}
                    >
                      {completeSignup.isPending && <Spinner data-icon="inline-start" />}
                      {t('auth.chooseRole.submit')}
                    </Button>
                    <FieldDescription className="text-center">
                      {t('auth.chooseRole.notYou')}{' '}
                      <Link to="/login">{t('auth.chooseRole.backToLogin')}</Link>
                    </FieldDescription>
                  </Field>
                </motion.div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
