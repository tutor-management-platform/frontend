import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RefreshCwIcon, UsersIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useWorkspaceMembers } from '@/entities/workspace'
import type { WorkspaceMember } from '@/entities/workspace'
import { AddMemberDialog } from '@/features/workspace-member-add'
import { RemoveMemberDialog } from '@/features/workspace-member-remove'
import { DataSwap, dataState, initialsOf } from '@/shared/lib'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Avatar,
  AvatarFallback,
  Button,
  Card,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Skeleton,
} from '@/shared/ui'

interface WorkspaceMembersPanelProps {
  workspaceId: string
  /** An archived workspace takes no new students. */
  archived: boolean
}

export function WorkspaceMembersPanel({ workspaceId, archived }: WorkspaceMembersPanelProps) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const membersQuery = useWorkspaceMembers(workspaceId)

  const members = membersQuery.data ?? []
  const memberIds = members.map((member) => member.tutorStudentId)

  return (
    <div className="relative flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          {t('workspaceMembers.count', { count: members.length })}
        </p>
        {!archived && <AddMemberDialog workspaceId={workspaceId} memberIds={memberIds} />}
      </div>

      <DataSwap
        state={dataState(membersQuery.status, members.length === 0)}
        className="flex flex-col gap-3"
      >
        {membersQuery.isPending && (
          <Card className="divide-y overflow-hidden p-0">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
            ))}
          </Card>
        )}

        {membersQuery.isError && (
          <Alert variant="destructive">
            <AlertTitle>{t('workspaceMembers.error.title')}</AlertTitle>
            <AlertDescription>{t('workspaceMembers.error.description')}</AlertDescription>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-fit"
              onClick={() => void membersQuery.refetch()}
            >
              <RefreshCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          </Alert>
        )}

        {membersQuery.isSuccess && members.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>{t('workspaceMembers.empty.title')}</EmptyTitle>
              {!archived && (
                <EmptyDescription>{t('workspaceMembers.empty.description')}</EmptyDescription>
              )}
            </EmptyHeader>
            {!archived && (
              <EmptyContent>
                <AddMemberDialog workspaceId={workspaceId} memberIds={memberIds} />
              </EmptyContent>
            )}
          </Empty>
        )}

        {membersQuery.isSuccess && members.length > 0 && (
          <Card className="divide-y overflow-hidden p-0">
            <AnimatePresence initial={false} mode="popLayout">
              {members.map((member) => (
                <motion.div
                  key={member.tutorStudentId}
                  layout={!reducedMotion}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                >
                  <MemberRow workspaceId={workspaceId} member={member} />
                </motion.div>
              ))}
            </AnimatePresence>
          </Card>
        )}
      </DataSwap>
    </div>
  )
}

function MemberRow({ workspaceId, member }: { workspaceId: string; member: WorkspaceMember }) {
  const { t, i18n } = useTranslation()
  const added = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
    new Date(member.addedAt),
  )

  return (
    <div className="hover:bg-muted/40 flex items-center gap-3 px-3 py-2.5 transition-colors sm:gap-4 sm:px-4">
      <Avatar>
        <AvatarFallback>{initialsOf(member.fullName)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-sm font-medium">{member.fullName}</p>
        <p className="text-muted-foreground truncate text-xs">{member.email}</p>
      </div>
      <span className="text-muted-foreground hidden shrink-0 text-xs tabular-nums sm:inline">
        {t('workspaceMembers.added', { date: added })}
      </span>
      <RemoveMemberDialog workspaceId={workspaceId} member={member} />
    </div>
  )
}
