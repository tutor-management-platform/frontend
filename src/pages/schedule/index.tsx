import { ScheduleCalendar } from '@/widgets/schedule-calendar'

// Thin composition: the calendar widget owns state (URL search), data and
// motion. The page only gives it the content-area frame. The grid needs the
// full viewport height, so the page pins itself instead of growing.
export function SchedulePage() {
  return (
    // min-h-0 beats the flex default min-height:auto — without it the grid's
    // intrinsic height wins over the fixed height and the page scrolls
    // instead of the grid.
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 flex-col p-4 md:h-[calc(100dvh-4.5rem)] md:p-6 md:pt-4">
      <ScheduleCalendar />
    </div>
  )
}
