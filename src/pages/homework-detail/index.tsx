import type { QueryClient } from '@tanstack/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, notFound, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import {
  ArrowLeftIcon,
  BookXIcon,
  CalendarClockIcon,
  FolderIcon,
  RefreshCwIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { HomeworkStatusPill, formatDeadline, homeworkQueryOptions } from '@/entities/homework'
import { HomeworkSubmissionPill, submissionQueryOptions } from '@/entities/submission'
import { sessionQueryOptions, useSession, useTimezone } from '@/entities/user'
import { useAllWorkspaces } from '@/entities/workspace'
import { DeleteHomeworkDialog } from '@/features/homework-delete'
import { EditHomeworkDialog } from '@/features/homework-edit'
import { HomeworkSubmissionSection } from '@/features/homework-submission'
import { isNotFoundError } from '@/shared/api'
import { useEntranceVariants } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { Badge, Button, buttonVariants, Card, Skeleton } from '@/shared/ui'
import { HomeworkAttachmentsSection } from '@/widgets/homeworks'

// Route loader. A student's own work is a second request, started alongside
// the homework rather than after it.
export async function ensureHomework(queryClient: QueryClient, id: string) {
  const session = queryClient.getQueryData(sessionQueryOptions().queryKey)
  if (session?.role === 'STUDENT') void queryClient.prefetchQuery(submissionQueryOptions(id))
  try {
    // A fresh entry is served from the cache; a stale one, e.g. of a homework
    // deleted since, is asked for again.
    await queryClient.fetchQuery(homeworkQueryOptions(id))
  } catch (error) {
    if (isNotFoundError(error)) throw notFound()
    throw error
  }
}

// Back returns to the list it came from, with its page and filter in the URL;
// opened from a link, the page has no such entry and goes to the list.
function useBackToList() {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()
  return () =>
    canGoBack ? router.history.back() : void navigate({ to: '/homeworks', search: { page: 0 } })
}

export function HomeworkDetailPage({ homeworkId }: { homeworkId: string }) {
  const { t, i18n } = useTranslation()
  const { container, item } = useEntranceVariants()
  const { data: homework } = useSuspenseQuery(homeworkQueryOptions(homeworkId))
  const { data: session } = useSession()
  const isStudent = session?.role === 'STUDENT'
  const back = useBackToList()

  const { data: workspaces } = useAllWorkspaces()
  const workspaceName = workspaces?.find((workspace) => workspace.id === homework.workspaceId)?.name

  const timezone = useTimezone()
  const formatMoment = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(iso),
    )

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-6 p-4 md:p-6"
    >
      <motion.div variants={item} className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon data-icon="inline-start" />
          {t('homeworks.details.back')}
        </Button>
        {!isStudent && (
          <div className="flex items-center gap-1">
            <EditHomeworkDialog homework={homework} />
            <DeleteHomeworkDialog homework={homework} onDeleted={back} />
          </div>
        )}
      </motion.div>

      <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <motion.div variants={item} className="flex flex-col gap-3">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight break-words md:text-3xl">
            {homework.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {isStudent ? (
              <HomeworkSubmissionPill homeworkId={homework.id} dueDate={homework.dueDate} />
            ) : (
              <HomeworkStatusPill status={homework.status} />
            )}
            {workspaceName && (
              <Badge variant="outline" className="rounded-full">
                <FolderIcon aria-hidden />
                {workspaceName}
              </Badge>
            )}
            <Badge variant="outline" className="rounded-full tabular-nums">
              <CalendarClockIcon aria-hidden />
              {homework.dueDate
                ? t('homeworks.details.due', {
                    date: formatDeadline(homework.dueDate, timezone, i18n.language),
                  })
                : t('homeworks.table.noDueDate')}
            </Badge>
          </div>
        </motion.div>

        <motion.section variants={item} aria-labelledby="homework-description">
          <Card className="gap-3 p-4 md:p-6">
            <h2
              id="homework-description"
              className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase"
            >
              {t('homeworks.details.description')}
            </h2>
            {homework.description ? (
              <p className="text-base leading-relaxed whitespace-pre-wrap break-words">
                {homework.description}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t('homeworks.details.noDescription')}
              </p>
            )}
          </Card>
        </motion.section>

        <motion.div variants={item} className="flex flex-col gap-6">
          <HomeworkAttachmentsSection homework={homework} editable={!isStudent} />
          {isStudent && <HomeworkSubmissionSection homework={homework} />}
        </motion.div>

        <motion.dl variants={item} className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 sm:gap-6">
          <div className="flex flex-col gap-1">
            <dt className="text-xs text-muted-foreground">{t('homeworks.details.created')}</dt>
            <dd className="tabular-nums">{formatMoment(homework.createdAt)}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs text-muted-foreground">{t('homeworks.details.updated')}</dt>
            <dd className="tabular-nums">{formatMoment(homework.updatedAt)}</dd>
          </div>
        </motion.dl>
      </article>
    </motion.div>
  )
}

export function HomeworkDetailSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6" aria-hidden>
      <Skeleton className="h-8 w-24" />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9 w-3/4" />
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-6 w-40 rounded-full" />
          </div>
        </div>
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    </div>
  )
}

export function HomeworkNotFound() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <BookXIcon className="size-5" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{t('homeworks.details.notFound.title')}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t('homeworks.details.notFound.description')}
        </p>
      </div>
      <Link to="/homeworks" search={{ page: 0 }} className={cn(buttonVariants({ variant: 'outline' }))}>
        <ArrowLeftIcon data-icon="inline-start" />
        {t('homeworks.details.backToList')}
      </Link>
    </div>
  )
}

export function HomeworkLoadError() {
  const { t } = useTranslation()
  const router = useRouter()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{t('homeworks.details.error.title')}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t('homeworks.details.error.description')}
        </p>
      </div>
      <Button variant="outline" onClick={() => void router.invalidate()}>
        <RefreshCwIcon data-icon="inline-start" />
        {t('common.retry')}
      </Button>
    </div>
  )
}
