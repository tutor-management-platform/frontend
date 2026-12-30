import { useEffect } from 'react'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'framer-motion'
import { FolderKanbanIcon, RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { WorkspaceStatus, WorkspaceSummary } from '@/entities/workspace'
import { useWorkspaces, WorkspaceStatusPill } from '@/entities/workspace'
import { CreateWorkspaceDialog } from '@/features/workspace-create'
import { WorkspaceStatusFilter } from '@/features/workspace-filter'
import { DataSwap, dataState, useEntranceVariants } from '@/shared/lib'
import { Button, Card, CardDescription, CardHeader, CardTitle, Pager, Skeleton } from '@/shared/ui'

function WorkspaceCard({ workspace }: { workspace: WorkspaceSummary }) {
  const { t } = useTranslation()
  return (
    <Link
      to="/workspaces/$workspaceId"
      params={{ workspaceId: workspace.id }}
      aria-label={workspace.name}
      className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full gap-2 transition-shadow group-hover:shadow-md">
        <CardHeader>
          <CardTitle className="truncate text-base">{workspace.name}</CardTitle>
          <CardDescription className="line-clamp-2 min-h-10">
            {workspace.description ?? t('workspaces.card.noDescription')}
          </CardDescription>
        </CardHeader>
        <div className="px-4 pb-1">
          <WorkspaceStatusPill status={workspace.status} />
        </div>
      </Card>
    </Link>
  )
}

function LoadingGrid() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  )
}

// Micro-feedback spring: critically damped (DESIGN.md §1.7).
const cardSpring = { type: 'spring', visualDuration: 0.25, bounce: 0 } as const

interface WorkspacesPageProps {
  page: number
  status?: WorkspaceStatus
}

// Both props arrive from the route's validated search params (?page=&status=).
export function WorkspacesPage({ page, status }: WorkspacesPageProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const router = useRouter()
  const { container, item } = useEntranceVariants()
  const reducedMotion = useReducedMotion() ?? false
  const workspaces = useWorkspaces(page, status)
  const totalPages = workspaces.data?.totalPages ?? 0
  const lastPage = Math.max(totalPages - 1, 0)
  // Only a fresh answer counts: while a page loads, the number of pages is of
  // the previous one.
  const isPastLastPage = workspaces.isSuccess && !workspaces.isFetching && page > lastPage

  useEffect(() => {
    if (isPastLastPage) {
      void navigate({ to: '/workspaces', search: { status, page: lastPage }, replace: true })
    }
  }, [isPastLastPage, lastPage, status, navigate])

  const goToPage = (next: number) => {
    void navigate({ to: '/workspaces', search: { status, page: next } })
  }

  // The answer may come after the tutor has opened another page.
  const showCreated = () => {
    if (router.state.location.pathname === '/workspaces') goToPage(0)
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="relative flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6"
    >
      <motion.div
        variants={item}
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <WorkspaceStatusFilter status={status} />
        <CreateWorkspaceDialog onCreated={showCreated} />
      </motion.div>

      <DataSwap
        state={dataState(workspaces.status, totalPages === 0)}
        reveal="items"
        className="flex flex-1 flex-col"
      >
        {workspaces.isPending && (
          <motion.div variants={item}>
            <LoadingGrid />
          </motion.div>
        )}

        {workspaces.isError && (
          <motion.div
            variants={item}
            className="flex flex-1 flex-col items-center justify-center gap-3 text-center"
          >
            <p className="text-sm text-muted-foreground">{t('workspaces.error.title')}</p>
            <Button variant="outline" onClick={() => void workspaces.refetch()}>
              <RefreshCwIcon data-icon="inline-start" />
              {t('workspaces.error.retry')}
            </Button>
          </motion.div>
        )}

        {workspaces.isSuccess && totalPages === 0 && (
          <motion.div
            variants={item}
            className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
          >
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderKanbanIcon className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">{t('workspaces.empty.title')}</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                {t('workspaces.empty.description')}
              </p>
            </div>
          </motion.div>
        )}

        {workspaces.isSuccess && totalPages > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
            {workspaces.data.content.map((workspace) => (
              <motion.div
                key={workspace.id}
                variants={item}
                whileHover={reducedMotion ? undefined : { y: -2 }}
                whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                transition={cardSpring}
              >
                <WorkspaceCard workspace={workspace} />
              </motion.div>
            ))}
          </div>
        )}
      </DataSwap>

      {totalPages > 1 && (
        <motion.div variants={item}>
          <Pager page={page} totalPages={totalPages} onPageChange={goToPage} />
        </motion.div>
      )}
    </motion.div>
  )
}
