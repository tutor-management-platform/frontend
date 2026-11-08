import { BanknoteIcon, CalendarClockIcon, CalendarX2Icon, CircleCheckIcon } from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { LessonStatus } from '../model/types'

const TONE: Record<LessonStatus, string> = {
  SCHEDULED: 'text-primary',
  COMPLETED: 'text-success',
  CANCELLED: 'text-destructive',
}

// The tone is forced: menu items recolor every descendant on focus.
const TILE: Record<LessonStatus, string> = {
  SCHEDULED: 'bg-primary/10 text-primary!',
  COMPLETED: 'bg-success/10 text-success!',
  CANCELLED: 'bg-destructive/10 text-destructive!',
}

interface LessonStatusIconProps extends LucideProps {
  status: LessonStatus
  /** A cancellation the students still pay for gets its own icon. */
  chargeable: boolean
}

function StatusGlyph({ status, chargeable, ...props }: LessonStatusIconProps) {
  if (status === 'COMPLETED') return <CircleCheckIcon {...props} />
  if (status === 'CANCELLED') {
    return chargeable ? <BanknoteIcon {...props} /> : <CalendarX2Icon {...props} />
  }
  return <CalendarClockIcon {...props} />
}

// Color lives in the icon only; the label next to it stays neutral.
export function LessonStatusIcon({ status, className, ...props }: LessonStatusIconProps) {
  return (
    <StatusGlyph aria-hidden status={status} className={cn(TONE[status], className)} {...props} />
  )
}

export function LessonStatusTile({ status, chargeable }: Omit<LessonStatusIconProps, 'className'>) {
  return (
    <span
      aria-hidden
      className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', TILE[status])}
    >
      <StatusGlyph status={status} chargeable={chargeable} className="size-4" />
    </span>
  )
}
