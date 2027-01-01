import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, notFound, useNavigate, useRouter } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeftIcon, BanknoteIcon, FolderXIcon, RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { workspaceQueryOptions, WorkspaceStatusPill } from '@/entities/workspace'
import { ScheduleLessonButton } from '@/features/lesson-create'
import { EditWorkspaceDialog } from '@/features/workspace-edit'
import { WorkspaceArchiveActions } from '@/features/workspace-archive'
import { DeleteWorkspaceDialog } from '@/features/workspace-delete'
import { isNotFoundError } from '@/shared/api'
import { useEntranceVariants } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  buttonVariants,
  Card,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/ui'
import { HomeworksPanel } from '@/widgets/homeworks'
import { WorkspaceMaterialsPanel } from '@/widgets/workspace-materials'
import { WorkspaceMembersPanel } from '@/widgets/workspace-members'

const TABS = ['overview', 'members', 'materials', 'homework'] as const

type WorkspaceTab = (typeof TABS)[number]

// The open tab and the homework list live in the URL, so Back from a homework
// lands on the same tab, page and filter. Every key is optional: a plain link
// to the workspace opens its overview.
export const workspaceDetailSearchSchema = z.object({
  tab: z.enum(TABS).optional().catch(undefined),
  homeworkPage: z.number().int().min(0).optional().catch(undefined),
  homeworkStatus: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional().catch(undefined),
})

export type WorkspaceDetailSearch = z.infer<typeof workspaceDetailSearchSchema>

// Route loader
export async function ensureWorkspace(queryClient: QueryClient, id: string) {
  try {
    await queryClient.ensureQueryData(workspaceQueryOptions(id))
  } catch (error) {
    if (isNotFoundError(error)) throw notFound()
    throw error
  }
}

// Value well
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

// Tab panel
function TabPanel({ value, children }: { value: WorkspaceTab; children: ReactNode }) {
  const reducedMotion = useReducedMotion() ?? false

  return (
    <TabsContent value={value} className="min-w-0 pt-5">
      <motion.div
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </TabsContent>
  )
}

export function WorkspaceDetailPage({
  workspaceId,
  search,
}: {
  workspaceId: string
  search: WorkspaceDetailSearch
}) {
  const { t, i18n } = useTranslation()
  const { container, item } = useEntranceVariants()
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions(workspaceId))
  const archived = workspace.status === 'ARCHIVED'
  const [archiveOpen, setArchiveOpen] = useState(false)

  // Panel state
  const [materialsPage, setMaterialsPage] = useState(0)
  const tab = search.tab ?? 'overview'
  const navigate = useNavigate({ from: '/workspaces/$workspaceId' })
  // A new tab replaces the entry, a new page or filter of the list adds one.
  const go = (next: WorkspaceDetailSearch, replace = false) =>
    void navigate({
      search: (previous: WorkspaceDetailSearch) => ({ ...previous, ...next }),
      replace,
      resetScroll: false,
    })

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
      className={cn('flex flex-1 flex-col gap-6 p-4 md:p-6', archived && 'opacity-90')}
    >
      {/* Back link */}

      <motion.div variants={item}>
        <Link to="/workspaces" search={{ page: 0 }} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
          <ArrowLeftIcon data-icon="inline-start" />
          {t('workspaces.detail.back')}
        </Link>
      </motion.div>

      <motion.div
        variants={item}
        className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"
      >
        {/* Title */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{workspace.name}</h1>
            <WorkspaceStatusPill status={workspace.status} />
          </div>
          <p className="max-w-prose text-sm text-muted-foreground">
            {workspace.description ?? t('workspaces.card.noDescription')}
          </p>
        </div>
        {/* Actions */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {!archived && <ScheduleLessonButton workspaceId={workspace.id} />}
          <EditWorkspaceDialog workspace={workspace} />
          <WorkspaceArchiveActions
            workspace={workspace}
            confirmOpen={archiveOpen}
            onConfirmOpenChange={setArchiveOpen}
          />
          <DeleteWorkspaceDialog workspace={workspace} onArchive={() => setArchiveOpen(true)} />
        </div>
      </motion.div>

      <motion.div variants={item}>
        <Tabs
          value={tab}
          onValueChange={(next) => {
            const picked = next as WorkspaceTab
            go({ tab: picked === 'overview' ? undefined : picked }, true)
          }}
          className="gap-0"
        >
          {/* Tab bar */}
          <div className="-mx-4 overflow-x-auto border-b px-4 md:-mx-6 md:px-6">
            <TabsList variant="line" className="h-10 w-fit gap-1 p-0">
              {TABS.map((value) => (
                <TabsTrigger key={value} value={value} className="px-3 after:bottom-0">
                  {t(`workspaces.detail.tabs.${value}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Overview tab */}
          <TabPanel value="overview">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
              {/* Price */}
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

              {/* Dates */}
              <ValueWell label={t('workspaces.detail.meta.label')}>
                <div className="flex flex-col gap-1.5 text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-muted-foreground">
                      {t('workspaces.detail.meta.created')}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatDate(workspace.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-muted-foreground">
                      {t('workspaces.detail.meta.updated')}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatDate(workspace.updatedAt)}
                    </span>
                  </div>
                </div>
              </ValueWell>
            </div>
          </TabPanel>

          {/* Members tab */}
          <TabPanel value="members">
            <WorkspaceMembersPanel workspaceId={workspaceId} archived={archived} />
          </TabPanel>

          {/* Materials tab */}
          <TabPanel value="materials">
            <WorkspaceMaterialsPanel
              workspaceId={workspaceId}
              archived={archived}
              page={materialsPage}
              onPageChange={setMaterialsPage}
            />
          </TabPanel>

          {/* Homework tab */}
          <TabPanel value="homework">
            <HomeworksPanel
              workspaceId={workspaceId}
              archived={archived}
              page={search.homeworkPage ?? 0}
              status={search.homeworkStatus}
              onPageChange={(page) => go({ homeworkPage: page || undefined })}
              onStatusChange={(status) => go({ homeworkPage: undefined, homeworkStatus: status })}
            />
          </TabPanel>
        </Tabs>
      </motion.div>
    </motion.div>
  )
}

// Loading state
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

// Not found state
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
      <Link to="/workspaces" search={{ page: 0 }} className={cn(buttonVariants({ variant: 'outline' }))}>
        <ArrowLeftIcon data-icon="inline-start" />
        {t('workspaces.detail.back')}
      </Link>
    </div>
  )
}

// Error state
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
