import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'
import { formatTime } from '@/shared/lib'
import { lessonEnd } from '../model/types'
import type { Lesson } from '../model/types'

// Deterministic hue per workspace so a tutor's lessons stay recognizable
// across sessions without storing a color anywhere. Applied only to the
// slim marker and the chip tint — the card itself stays neutral (DESIGN.md
// §1.2: color is information, not decoration).
function workspaceHue(workspaceId: string): number {
  let hash = 0
  for (let index = 0; index < workspaceId.length; index += 1) {
    hash = (hash * 31 + workspaceId.charCodeAt(index)) % 360
  }
  return hash
}

interface LessonCardProps {
  lesson: Lesson
  workspaceName?: string
  timezone: string
  locale: string
  /** 'block' = positioned box in the time grid; 'row' = compact month line. */
  variant?: 'block' | 'row'
  /** Short grid blocks fit the title and start time on one line. */
  dense?: boolean
  /** Turns the card into a button that opens the lesson. */
  onOpen?: () => void
  className?: string
}

export function LessonCard({
  lesson,
  workspaceName,
  timezone,
  locale,
  variant = 'block',
  dense = false,
  onOpen,
  className,
}: LessonCardProps) {
  const { t } = useTranslation()
  const title = lesson.title ?? t('schedule.grid.noTitle')
  const cancelled = lesson.status === 'CANCELLED'
  const titleContent = (
    <>
      <span className={cn('truncate font-medium', cancelled && 'text-muted-foreground line-through')}>
        {title}
      </span>
      {cancelled && <span className="sr-only">{`, ${t('schedule.grid.cancelled')}`}</span>}
    </>
  )
  const start = formatTime(lesson.scheduledStart, timezone, locale)
  const hue = lesson.workspaceId ? workspaceHue(lesson.workspaceId) : undefined
  const marker =
    hue === undefined
      ? undefined
      : { backgroundColor: `oklch(0.65 0.14 ${hue})` }
  const Root = onOpen ? 'button' : 'div'
  const interactive = onOpen && {
    type: 'button' as const,
    onClick: onOpen,
  }
  const interactiveClass =
    onOpen &&
    'w-full cursor-pointer text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring'

  if (variant === 'row') {
    return (
      <Root
        {...interactive}
        className={cn(
          'flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs',
          interactiveClass,
          onOpen && 'hover:bg-muted',
          className,
        )}
      >
        <span
          aria-hidden
          className="size-1.5 shrink-0 rounded-full bg-primary"
          style={marker}
        />
        <span className="shrink-0 text-muted-foreground tabular-nums">{start}</span>
        {titleContent}
      </Root>
    )
  }

  const range = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  }).formatRange(new Date(lesson.scheduledStart), lessonEnd(lesson))

  return (
    <Root
      {...interactive}
      className={cn(
        'relative flex h-full min-w-0 overflow-hidden rounded-lg border bg-card pr-2 pl-2.5 text-xs shadow-xs',
        dense ? 'items-center gap-1' : 'flex-col gap-0.5 py-1',
        cancelled && 'border-dashed bg-muted/40 shadow-none',
        interactiveClass,
        onOpen &&
          'justify-start transition-[background-color,scale] hover:bg-muted/60 active:scale-[0.98]',
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 w-0.5 rounded-full bg-primary"
        style={marker}
      />
      <span className="flex min-w-0 items-center gap-1 leading-tight">{titleContent}</span>
      {dense ? (
        <span className="shrink-0 text-muted-foreground tabular-nums">{start}</span>
      ) : (
        <span className="truncate text-muted-foreground tabular-nums">{range}</span>
      )}
      {!dense && workspaceName && (
        <span className="mt-auto truncate text-[11px] text-muted-foreground">
          {workspaceName}
        </span>
      )}
    </Root>
  )
}
