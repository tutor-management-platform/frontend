import { useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeftIcon, CalendarClockIcon, FolderIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { HomeworkStatusPill, formatDeadline } from '@/entities/homework'
import type { Homework } from '@/entities/homework'
import { useTimezone } from '@/entities/user'
import { useAllWorkspaces } from '@/entities/workspace'
import { useEntranceVariants } from '@/shared/lib'
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui'

interface HomeworkDetailsDialogProps {
  /** Open while set; the dialog closes by calling onClose. */
  homework?: Homework
  onClose: () => void
  /**
   * Header actions for the shown homework. The widget composes other features
   * (edit, delete) here, since features don't import each other.
   */
  actions?: (homework: Homework) => ReactNode
  /** More blocks under the description, composed by the widget the same way. */
  sections?: (homework: Homework) => ReactNode
  /** Replaces the homework status, e.g. with the student's own progress. */
  status?: (homework: Homework) => ReactNode
}

export function HomeworkDetailsDialog({
  homework,
  onClose,
  actions,
  sections,
  status,
}: HomeworkDetailsDialogProps) {
  // Keeps the last homework rendered while the dialog animates out.
  const [shown, setShown] = useState(homework)
  if (homework && homework !== shown) setShown(homework)

  // The view covers the content area only, so the sidebar stays usable: a
  // click there navigates instead of closing the view.
  return (
    <Dialog
      open={Boolean(homework)}
      onOpenChange={(open) => !open && onClose()}
      modal="trap-focus"
      disablePointerDismissal
    >
      <DialogContent size="fullscreen" showCloseButton={false}>
        {shown && (
          <HomeworkDetailsView
            homework={shown}
            actions={actions}
            sections={sections}
            status={status}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function HomeworkDetailsView({
  homework,
  actions,
  sections,
  status,
}: Omit<HomeworkDetailsDialogProps, 'homework' | 'onClose'> & { homework: Homework }) {
  const { t, i18n } = useTranslation()
  const { container, item } = useEntranceVariants()
  // Mounted only while a homework is shown, so the list never pays for this query.
  const { data: workspaces } = useAllWorkspaces()
  const workspaceName = workspaces?.find((workspace) => workspace.id === homework.workspaceId)?.name

  const timezone = useTimezone()
  const formatMoment = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(iso),
    )

  return (
    <>
      <header className="flex items-center justify-between gap-2 border-b bg-background/80 px-2 py-2 backdrop-blur-md supports-backdrop-filter:bg-background/70 md:px-4">
        <DialogClose render={<Button variant="ghost" className="h-11 sm:h-9" />}>
          <ArrowLeftIcon data-icon="inline-start" />
          {t('homeworks.details.back')}
        </DialogClose>
        {actions && <div className="flex items-center gap-1">{actions(homework)}</div>}
      </header>

      <div className="overflow-y-auto overscroll-contain">
        <motion.article
          variants={container}
          initial="hidden"
          animate="visible"
          className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-6 md:py-10"
        >
          <motion.div variants={item} className="flex flex-col gap-3">
            <DialogTitle className="text-2xl leading-tight font-semibold tracking-tight break-words md:text-3xl">
              {homework.title}
            </DialogTitle>
            <DialogDescription render={<div />} className="flex flex-wrap items-center gap-2">
              {status ? status(homework) : <HomeworkStatusPill status={homework.status} />}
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
            </DialogDescription>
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

          {sections && <motion.div variants={item}>{sections(homework)}</motion.div>}

          <motion.dl
            variants={item}
            className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 sm:gap-6"
          >
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">{t('homeworks.details.created')}</dt>
              <dd className="tabular-nums">{formatMoment(homework.createdAt)}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">{t('homeworks.details.updated')}</dt>
              <dd className="tabular-nums">{formatMoment(homework.updatedAt)}</dd>
            </div>
          </motion.dl>
        </motion.article>
      </div>
    </>
  )
}
