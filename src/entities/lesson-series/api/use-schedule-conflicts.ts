import { useState } from 'react'
import type { ScheduleConflictItem } from '@/shared/api'
import { scheduleConflicts } from '@/shared/api'

interface Conflicts {
  items: ScheduleConflictItem[]
  /** The request that leaves the taken dates out failed too: no date is free. */
  allTaken: boolean
}

const NONE: Conflicts = { items: [], allTaken: false }

/** Keeps the dates of a 409 answer until the tutor changes the form or saves without them. */
export function useScheduleConflicts() {
  const [conflicts, setConflicts] = useState(NONE)
  return {
    ...conflicts,
    capture: (error: unknown, skipConflicts: boolean) =>
      setConflicts({ items: scheduleConflicts(error), allTaken: skipConflicts }),
    clear: () => setConflicts(NONE),
  }
}
