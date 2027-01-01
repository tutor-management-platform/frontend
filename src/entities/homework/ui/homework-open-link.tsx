import { Link } from '@tanstack/react-router'

import { cn } from '@/shared/lib/utils'

interface HomeworkOpenLinkProps {
  homeworkId: string
  title: string
  className?: string
}

// The title is the row's one interactive element: its ::after stretches over the
// nearest positioned ancestor (a table row or a card), so a click anywhere opens
// the homework while the accessible name stays the title. Siblings that must
// stay clickable on top sit at `relative z-10`.
export function HomeworkOpenLink({ homeworkId, title, className }: HomeworkOpenLinkProps) {
  return (
    <Link
      to="/homeworks/$homeworkId"
      params={{ homeworkId }}
      title={title}
      className={cn(
        'min-w-0 truncate text-left font-medium outline-none after:absolute after:inset-0 after:content-[""] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset',
        className,
      )}
    >
      {title}
    </Link>
  )
}
