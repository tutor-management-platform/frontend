import { useTranslation } from 'react-i18next'
import { BookOpenIcon, ChevronLeftIcon, ChevronRightIcon, RefreshCwIcon } from 'lucide-react'

import {
  HomeworkCard,
  HomeworkOpenButton,
  HomeworkStatusPill,
  formatDeadline,
  useHomeworks,
} from '@/entities/homework'
import type { Homework, HomeworkStatus } from '@/entities/homework'
import { HomeworkSubmissionPill } from '@/entities/submission'
import { useSession, useTimezone } from '@/entities/user'
import { CreateHomeworkDialog } from '@/features/homework-create'
import { DeleteHomeworkDialog } from '@/features/homework-delete'
import { HomeworkDetailsDialog } from '@/features/homework-details'
import { HomeworkSubmissionSection } from '@/features/homework-submission'
import { EditHomeworkDialog } from '@/features/homework-edit'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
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
import { DataSwap, dataState } from '@/shared/lib'
import { useHomeworkView } from '../model/use-homework-view'
import { HomeworkAttachmentsSection } from './homework-attachments-section'

const PAGE_SIZE = 20
const FILTERS = ['ALL', 'TODO', 'IN_PROGRESS', 'COMPLETED'] as const

interface HomeworksPanelProps {
  /** Scope to one workspace; omitted means every workspace the user can see. */
  workspaceId?: string
  page: number
  status?: HomeworkStatus
  onPageChange: (page: number) => void
  onStatusChange: (status?: HomeworkStatus) => void
}

function HomeworksSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4 sm:p-0">
      {Array.from({ length: 5 }).map((_, index) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <div key={`homework-skeleton-${index}`} className="flex items-center gap-3">
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="hidden h-4 w-24 sm:block" />
        </div>
      ))}
    </div>
  )
}

export function HomeworksPanel({
  workspaceId,
  page,
  status,
  onPageChange,
  onStatusChange,
}: HomeworksPanelProps) {
  const { t, i18n } = useTranslation()

  const { data: session } = useSession()
  const isStudent = session?.role === 'STUDENT'

  const homeworksQuery = useHomeworks({ workspaceId, page, status, size: PAGE_SIZE })
  const totalPages = homeworksQuery.data?.totalPages ?? 0
  const totalElements = homeworksQuery.data?.totalElements ?? 0

  const view = useHomeworkView(homeworksQuery.data?.content)

  const timezone = useTimezone()
  const formatDue = (iso: string | undefined) =>
    iso ? formatDeadline(iso, timezone, i18n.language) : t('homeworks.table.noDueDate')
  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(iso))

  const submissionPill = (homework: Homework) => (
    <HomeworkSubmissionPill homeworkId={homework.id} dueDate={homework.dueDate} />
  )

  const rowActions = (homework: Homework) =>
    isStudent ? null : (
      <div className="flex shrink-0 items-center gap-1">
        <EditHomeworkDialog homework={homework} />
        <DeleteHomeworkDialog homework={homework} />
      </div>
    )

  return (
    <div className="relative flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">
            {t('homeworks.header.count', { count: totalElements })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isStudent && (
          <ToggleGroup
            value={[status ?? 'ALL']}
            aria-label={t('homeworks.filter.label')}
            onValueChange={(next) => {
              const picked = next.at(0) ?? 'ALL'
              onPageChange(0)
              onStatusChange(picked === 'ALL' ? undefined : (picked as HomeworkStatus))
            }}
          >
            {FILTERS.map((filter) => (
              <ToggleGroupItem key={filter} value={filter} variant="outline" size="sm">
                {filter === 'ALL' ? t('homeworks.filter.all') : t(`homeworks.status.${filter}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          )}

          {!isStudent && <CreateHomeworkDialog workspaceId={workspaceId} />}
        </div>
      </div>

      <DataSwap
        state={dataState(homeworksQuery.status, totalElements === 0)}
        className="flex flex-col gap-4 md:gap-6"
      >
        {homeworksQuery.isPending && (
          <div>
            <Card className="overflow-hidden sm:p-4">
              <HomeworksSkeleton />
            </Card>
          </div>
        )}

        {homeworksQuery.isError && (
          <div>
            <Alert variant="destructive">
              <AlertTitle>{t('homeworks.error.title')}</AlertTitle>
              <AlertDescription>{t('homeworks.error.description')}</AlertDescription>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-fit"
                onClick={() => void homeworksQuery.refetch()}
              >
                <RefreshCwIcon data-icon="inline-start" />
                {t('common.retry')}
              </Button>
            </Alert>
          </div>
        )}

        {homeworksQuery.isSuccess && totalElements === 0 && (
          <div>
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BookOpenIcon />
                </EmptyMedia>
                <EmptyTitle>
                  {isStudent ? t('homeworks.empty.student.title') : t('homeworks.empty.tutor.title')}
                </EmptyTitle>
                <EmptyDescription>
                  {isStudent
                    ? t('homeworks.empty.student.description')
                    : t('homeworks.empty.tutor.description')}
                </EmptyDescription>
              </EmptyHeader>
              {!isStudent && (
                <EmptyContent>
                  <CreateHomeworkDialog workspaceId={workspaceId} />
                </EmptyContent>
              )}
            </Empty>
          </div>
        )}

        {homeworksQuery.isSuccess && homeworksQuery.data.content.length > 0 && (
          <div>
            {/* Below `sm` the table collapses to cards — no horizontal scroll (DESIGN.md §5.1). */}
            <div className="flex flex-col gap-3 sm:hidden">
              {homeworksQuery.data.content.map((homework) => (
                <HomeworkCard
                  key={homework.id}
                  homework={homework}
                  onOpen={() => view.open(homework)}
                  actions={rowActions(homework)}
                  status={isStudent ? submissionPill(homework) : undefined}
                />
              ))}
            </div>

            <Card className="hidden overflow-hidden p-0 sm:block">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>{t('homeworks.table.title')}</TableHead>
                    <TableHead>{t('homeworks.table.status')}</TableHead>
                    <TableHead>{t('homeworks.table.dueDate')}</TableHead>
                    <TableHead className="text-right">{t('homeworks.table.created')}</TableHead>
                    {!isStudent && (
                      <TableHead className="w-24 text-right">
                        {t('homeworks.table.actions')}
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {homeworksQuery.data.content.map((homework) => (
                    <TableRow key={homework.id} className="relative transition-colors hover:bg-muted/30">
                      <TableCell className="max-w-0 w-1/2">
                        <HomeworkOpenButton
                          title={homework.title}
                          onOpen={() => view.open(homework)}
                          className="block w-full"
                        />
                      </TableCell>
                      <TableCell>
                        {isStudent ? (
                          submissionPill(homework)
                        ) : (
                          <HomeworkStatusPill status={homework.status} />
                        )}
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {formatDue(homework.dueDate)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatDate(homework.createdAt)}
                      </TableCell>
                      {!isStudent && (
                        <TableCell>
                          <div className="relative z-10 flex items-center justify-end gap-1">
                            {rowActions(homework)}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-2">
            <p className="text-xs text-muted-foreground">
              {t('homeworks.pagination.position', { page: page + 1, total: totalPages })}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => onPageChange(page - 1)}
              >
                <ChevronLeftIcon data-icon="inline-start" />
                {t('homeworks.pagination.previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => onPageChange(page + 1)}
              >
                {t('homeworks.pagination.next')}
                <ChevronRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </div>
        )}
      </DataSwap>

      <HomeworkDetailsDialog
        homework={view.homework}
        onClose={view.close}
        status={isStudent ? submissionPill : undefined}
        sections={(homework) =>
          isStudent ? (
            <div className="flex flex-col gap-6">
              <HomeworkAttachmentsSection homework={homework} editable={false} />
              <HomeworkSubmissionSection homework={homework} />
            </div>
          ) : (
            <HomeworkAttachmentsSection homework={homework} />
          )
        }
        actions={
          isStudent
            ? undefined
            : (homework) => (
                <>
                  <EditHomeworkDialog homework={homework} onSaved={view.update} />
                  <DeleteHomeworkDialog homework={homework} onDeleted={view.close} />
                </>
              )
        }
      />
    </div>
  )
}
