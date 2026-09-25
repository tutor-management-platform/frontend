import type { QueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, notFound, useRouter } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { ArrowLeftIcon, BanknoteIcon, FolderXIcon, RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { HomeworkStatus } from '@/entities/homework'
import { workspaceQueryOptions, WorkspaceStatusPill } from '@/entities/workspace'
import { EditWorkspaceDialog } from '@/features/workspace-edit'
import { WorkspaceArchiveActions } from '@/features/workspace-archive'
import { isNotFoundError } from '@/shared/api'
import { useEntranceVariants } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { Button, buttonVariants, Card, Skeleton } from '@/shared/ui'
import { HomeworksPanel } from '@/widgets/homeworks'

// Shared loader for the detail route (and its test). Only an unknown/foreign id
// (403/404) becomes a not-found page; every other failure propagates to the
// route's errorComponent instead of being mislabelled as "not found".
export async function ensureWorkspace(queryClient: QueryClient, id: string) {
  try {
    await queryClient.ensureQueryData(workspaceQueryOptions(id))
  } catch (error) {
    if (isNotFoundError(error)) throw notFound()
    throw error
  }
}

// AirForm value well (DESIGN.md §1.1): white card → tinted panel → white inset.
function ValueWell({
  label,
  icon,
  children,
}: {
  label: string
  icon?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Card className="rounded-2xl p-2">
      <div className="rounded-xl bg-muted/60 p-1.5">
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <span className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
            {label}
          </span>
          {icon}
        </div>
        <div className="rounded-lg bg-card px-3 py-3 shadow-xs">{children}</div>
      </div>
    </Card>
  )
}

export function WorkspaceDetailPage({ workspaceId }: { workspaceId: string }) {
  const { t, i18n } = useTranslation()
  const { container, item } = useEntranceVariants()
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions(workspaceId))

  // Homework paging/filtering is local here: the detail URL stays about the
  // workspace, not about a panel nested inside it.
  const [homeworkPage, setHomeworkPage] = useState(0)
  const [homeworkStatus, setHomeworkStatus] = useState<HomeworkStatus>()

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(iso))
  const price =
    workspace.lessonPrice != null && workspace.currency
      ? new Intl.NumberFormat(i18n.language, {
          style: 'currency',
          currency: workspace.currency,
        }).format(workspace.lessonPrice)
      : null

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className={cn(
        'flex flex-1 flex-col gap-6 p-4 md:p-6',
        workspace.status === 'ARCHIVED' && 'opacity-90',
      )}
    >
      <motion.div variants={item}>
        <Link to="/workspaces" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
          <ArrowLeftIcon data-icon="inline-start" />
          {t('workspaces.detail.back')}
        </Link>
      </motion.div>

      <motion.div
        variants={item}
        className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{workspace.name}</h1>
            <WorkspaceStatusPill status={workspace.status} />
          </div>
          <p className="max-w-prose text-sm text-muted-foreground">
            {workspace.description ?? t('workspaces.card.noDescription')}
          </p>
        </div>
        {/* Destructive action visually separated from the primary edit action. */}
        <div className="flex shrink-0 items-center gap-2">
          <EditWorkspaceDialog workspace={workspace} />
          <WorkspaceArchiveActions workspace={workspace} />
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
        <motion.div variants={item}>
          <ValueWell
            label={t('workspaces.detail.price.label')}
            icon={<BanknoteIcon aria-hidden className="size-3.5 text-muted-foreground" />}
          >
            {price ? (
              <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">
                {price}
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">
                {t('workspaces.detail.price.empty')}
              </span>
            )}
          </ValueWell>
        </motion.div>

        <motion.div variants={item}>
          <ValueWell label={t('workspaces.detail.meta.label')}>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-muted-foreground">{t('workspaces.detail.meta.created')}</span>
                <span className="font-medium tabular-nums">{formatDate(workspace.createdAt)}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-muted-foreground">{t('workspaces.detail.meta.updated')}</span>
                <span className="font-medium tabular-nums">{formatDate(workspace.updatedAt)}</span>
              </div>
            </div>
          </ValueWell>
        </motion.div>
      </div>

      <motion.div variants={item} className="mt-4">
        <HomeworksPanel
          workspaceId={workspaceId}
          page={homeworkPage}
          status={homeworkStatus}
          onPageChange={setHomeworkPage}
          onStatusChange={setHomeworkStatus}
        />
      </motion.div>
    </motion.div>
  )
}

export function WorkspaceDetailSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <Skeleton className="h-7 w-40" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    </div>
  )
}

export function WorkspaceNotFound() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <FolderXIcon className="size-5" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{t('workspaces.detail.notFound.title')}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t('workspaces.detail.notFound.description')}
        </p>
      </div>
      <Link to="/workspaces" className={cn(buttonVariants({ variant: 'outline' }))}>
        <ArrowLeftIcon data-icon="inline-start" />
        {t('workspaces.detail.back')}
      </Link>
    </div>
  )
}

// Shown for real load failures (500 / network) — distinct from the not-found
// page so an outage isn't mislabelled as "this workspace doesn't exist".
export function WorkspaceLoadError() {
  const { t } = useTranslation()
  const router = useRouter()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm text-muted-foreground">{t('workspaces.error.title')}</p>
      <Button variant="outline" onClick={() => void router.invalidate()}>
        <RefreshCwIcon data-icon="inline-start" />
        {t('workspaces.error.retry')}
      </Button>
    </div>
  )
}
