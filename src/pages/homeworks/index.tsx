import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { ChevronLeftIcon, ChevronRightIcon, RefreshCwIcon, BookOpenIcon, PlusIcon } from 'lucide-react'
import type { HomeworkStatus, Homework } from '@/entities/homework'
import { useHomeworks } from '@/entities/homework'
import { useEntranceVariants } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { useSession } from '@/entities/user'
import {
  Badge,
  Button,
  Card,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui'
import { CreateHomeworkDialog } from '@/features/homework-create'
import { EditHomeworkDialog } from '@/features/homework-edit'
import { DeleteHomeworkDialog } from '@/features/homework-delete'

interface HomeworksPageProps {
  page: number
  status?: HomeworkStatus
}

function HomeworkStatusPill({ status }: { status: HomeworkStatus }) {
  const isDone = status === 'COMPLETED'
  const isProgress = status === 'IN_PROGRESS'
  return (
    <Badge
      variant="secondary"
      className={cn(
        'rounded-full border-transparent',
        isDone ? 'bg-success/10 text-success' : isProgress ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
      )}
    >
      {isDone ? 'Completed' : isProgress ? 'In Progress' : 'To Do'}
    </Badge>
  )
}

function TableSkeleton({ isStudent }: { isStudent: boolean }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Workspace</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead className="text-right">Created</TableHead>
            {!isStudent && <TableHead className="w-24 text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }).map((_, i) => (
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <TableRow key={`skeleton-${i}`}>
              <TableCell>
                <Skeleton className="h-4 w-40" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-32" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-20 rounded-full" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-24" />
              </TableCell>
              <TableCell className="text-right">
                <Skeleton className="ml-auto h-4 w-24" />
              </TableCell>
              {!isStudent && (
                <TableCell>
                  <Skeleton className="ml-auto h-8 w-16" />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function HomeworksPage({ page, status }: HomeworksPageProps) {
  const { i18n } = useTranslation()
  const navigate = useNavigate()
  const { container, item } = useEntranceVariants()
  
  const { data: session } = useSession()
  const isStudent = session?.role === 'STUDENT'

  const queryStatus = status ?? undefined
  const homeworksQuery = useHomeworks({ page, status: queryStatus })

  useEffect(() => {
    if (
      homeworksQuery.isSuccess && 
      homeworksQuery.data.content.length === 0 && 
      homeworksQuery.data.totalElements > 0 && 
      page > 0
    ) {
      void navigate({ to: '/homeworks', search: { status, page: page - 1 } })
    }
  }, [homeworksQuery.isSuccess, homeworksQuery.data, page, status, navigate])

  const formatDate = (iso: string | undefined) =>
    iso ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(new Date(iso)) : '—'

  const setFilter = (next: string) => {
    void navigate({
      to: '/homeworks',
      search: {
        page: 0,
        status: next === 'ALL' ? undefined : (next as HomeworkStatus),
      }, 
    })
  }

  const currentFilter = status ?? 'ALL'
  const totalPages = homeworksQuery.data?.totalPages ?? 0

  const isError = homeworksQuery.isError
  const displayErrorMessage = 'Could not load homeworks.'

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6"
    >
      <motion.div variants={item} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ToggleGroup
          value={[currentFilter]}
          onValueChange={(val) => setFilter(val.at(0) ?? 'ALL')}
        >
          <ToggleGroupItem value="ALL" variant="outline" size="sm">All</ToggleGroupItem>
          <ToggleGroupItem value="TODO" variant="outline" size="sm">To Do</ToggleGroupItem>
          <ToggleGroupItem value="IN_PROGRESS" variant="outline" size="sm">In Progress</ToggleGroupItem>
          <ToggleGroupItem value="COMPLETED" variant="outline" size="sm">Completed</ToggleGroupItem>
        </ToggleGroup>
        
        {!isStudent && (
          <CreateHomeworkDialog>
            <Button size="sm">
              <PlusIcon data-icon="inline-start" />
              Add Homework
            </Button>
          </CreateHomeworkDialog>
        )}
      </motion.div>

      <motion.div variants={item}>
        <Card className="overflow-hidden">
          {homeworksQuery.isPending && <TableSkeleton isStudent={isStudent} />}

          {isError && (
            <div 
              role="alert" 
              aria-live="assertive" 
              className="flex flex-col items-center justify-center gap-3 p-12 text-center"
            >
              <p className="text-sm text-muted-foreground">{displayErrorMessage}</p>
              <Button variant="outline" onClick={() => void homeworksQuery.refetch()}>
                <RefreshCwIcon data-icon="inline-start" />
                Retry
              </Button>
            </div>
          )}

          {homeworksQuery.isSuccess && homeworksQuery.data.totalElements === 0 && (
            <div 
              role="status" 
              aria-live="polite" 
              className="flex flex-col items-center justify-center gap-3 p-12 text-center"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BookOpenIcon className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">No homeworks found</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {isStudent 
                    ? "You don't have any homeworks yet."
                    : "You haven't assigned any homeworks yet."}
                </p>
              </div>
            </div>
          )}

          {homeworksQuery.isSuccess && homeworksQuery.data.content.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Workspace</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="text-right">Created</TableHead>
                    {!isStudent && <TableHead className="w-24 text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {homeworksQuery.data.content.map((homework: Homework) => (
                    <TableRow 
                      key={homework.id}
                      className="group transition-colors hover:bg-muted/30"
                    >
                      <TableCell>
                        <span className="font-medium">{homework.title}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {homework.workspaceName || '—'}
                      </TableCell>
                      <TableCell>
                        <HomeworkStatusPill status={homework.status} />
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {formatDate(homework.dueDate)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatDate(homework.createdAt)}
                      </TableCell>
                      {!isStudent && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                            <EditHomeworkDialog homework={homework} />
                            <DeleteHomeworkDialog homework={homework} />
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </motion.div>

      {totalPages > 1 && (
        <motion.div variants={item} className="flex items-center justify-between px-2">
          <p className="text-xs text-muted-foreground">
            Page {page + 1} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => void navigate({ to: '/homeworks', search: { status, page: page - 1 } })}
            >
              <ChevronLeftIcon data-icon="inline-start" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => void navigate({ to: '/homeworks', search: { status, page: page + 1 } })}
            >
              Next
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
