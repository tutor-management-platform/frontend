import { cn } from '@/shared/lib/utils'

interface HomeworkOpenButtonProps {
  title: string
  onOpen: () => void
  className?: string
}

// The title is the row's one interactive element: its ::after stretches over the
// nearest positioned ancestor (a table row or a card), so a click anywhere opens
// the homework while the accessible name stays the title. Siblings that must
// stay clickable on top sit at `relative z-10`.
export function HomeworkOpenButton({ title, onOpen, className }: HomeworkOpenButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onOpen}
      className={cn(
        'min-w-0 cursor-pointer truncate text-left font-medium outline-none after:absolute after:inset-0 after:content-[""] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset',
        className,
      )}
    >
      {title}
    </button>
  )
}
