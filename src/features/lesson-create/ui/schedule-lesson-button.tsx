import { useState } from 'react'
import { CalendarPlusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTimezone } from '@/entities/user'
import { Button } from '@/shared/ui'
import { CreateLessonDialog } from './create-lesson-dialog'

// The lesson always goes to this workspace; otherwise it is an ordinary one
// that the schedule shows like any other.
export function ScheduleLessonButton({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const timezone = useTimezone()
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <CalendarPlusIcon data-icon="inline-start" />
        {t('schedule.create.fromWorkspace')}
      </Button>
      <CreateLessonDialog
        open={open}
        onOpenChange={setOpen}
        timezone={timezone}
        workspaceId={workspaceId}
      />
    </>
  )
}
