import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { CircleCheckIcon, CircleIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { InviteStudentDialog } from '@/features/student-invite'
import { CreateWorkspaceDialog } from '@/features/workspace-create'
import { useEntranceVariants } from '@/shared/lib'
import { Card } from '@/shared/ui'
import { AddLessonButton } from './add-lesson-button'

interface FirstRunProps {
  hasWorkspace: boolean
  hasStudent: boolean
  timezone: string
}

/** A new account: the three things that put a first lesson on the calendar. */
export function FirstRun({ hasWorkspace, hasStudent, timezone }: FirstRunProps) {
  const { t } = useTranslation()
  const { item } = useEntranceVariants()

  return (
    <>
      <motion.div variants={item} className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
          {t('overview.start.title')}
        </h1>
        <p className="text-muted-foreground text-sm">{t('overview.start.description')}</p>
      </motion.div>
      <motion.div variants={item}>
        <Card className="py-0">
          <ol className="flex flex-col divide-y">
            <Step
              done={hasWorkspace}
              title={t('overview.start.workspace.title')}
              description={t('overview.start.workspace.description')}
            >
              <CreateWorkspaceDialog />
            </Step>
            <Step
              done={hasStudent}
              title={t('overview.start.student.title')}
              description={t('overview.start.student.description')}
            >
              <InviteStudentDialog variant={hasWorkspace ? 'default' : 'outline'} />
            </Step>
            <Step
              title={t('overview.start.lesson.title')}
              description={t('overview.start.lesson.description')}
            >
              <AddLessonButton timezone={timezone} variant="outline" />
            </Step>
          </ol>
        </Card>
      </motion.div>
    </>
  )
}

interface StepProps {
  done?: boolean
  title: string
  description: string
  /** What takes the step; gone once it is done. */
  children: ReactNode
}

function Step({ done = false, title, description, children }: StepProps) {
  const { t } = useTranslation()
  const Icon = done ? CircleCheckIcon : CircleIcon

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-4 p-4 md:p-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
      <Icon
        aria-hidden
        className={
          done ? 'text-success size-5 self-start' : 'text-muted-foreground size-5 self-start'
        }
      />
      <div className="flex flex-col gap-1">
        <h2 className="text-base leading-5 font-medium">{title}</h2>
        <p className="text-muted-foreground max-w-prose text-pretty">{description}</p>
      </div>
      <div className="flex min-h-8 items-center max-lg:col-start-2">
        {done ? <span className="text-success">{t('overview.start.done')}</span> : children}
      </div>
    </li>
  )
}
