import { useState } from 'react'
import { PlusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CreateLessonDialog } from '@/features/lesson-create'
import { Button } from '@/shared/ui'

interface AddLessonButtonProps {
  timezone: string
  variant?: 'default' | 'outline'
}

export function AddLessonButton({ timezone, variant }: AddLessonButtonProps) {
  const { t } = useTranslation()
  // Undefined until first asked for: the form loads data of its own.
  const [open, setOpen] = useState<boolean>()

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <PlusIcon data-icon="inline-start" />
        {t('schedule.empty.cta')}
      </Button>
      {open !== undefined && (
        <CreateLessonDialog open={open} onOpenChange={setOpen} timezone={timezone} />
      )}
    </>
  )
}
