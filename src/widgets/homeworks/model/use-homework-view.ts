import { useState } from 'react'
import { useLocation, useNavigate, useRouter } from '@tanstack/react-router'

import type { Homework } from '@/entities/homework'

// History state survives a reload, but the view is seeded from a row of the
// list in memory, so an entry only counts if this page load pushed it.
const PAGE_LOAD = crypto.randomUUID()

interface HomeworkViewState {
  homeworkView?: { id: string; load: string }
}

// The open homework lives in a history entry on the same URL: the back gesture
// closes the view and the list keeps its page and filter.
export function useHomeworkView(homeworks: readonly Homework[] | undefined) {
  const navigate = useNavigate()
  const router = useRouter()
  const entry = useLocation({
    select: (location) => (location.state as HomeworkViewState).homeworkView,
  })
  const [seed, setSeed] = useState<Homework>()

  const openId = entry?.load === PAGE_LOAD ? entry.id : undefined
  // The list wins once it refetches; the seed covers a homework the current
  // page or filter no longer shows, e.g. right after its status was edited.
  const homework =
    openId === undefined
      ? undefined
      : (homeworks?.find((candidate) => candidate.id === openId) ??
        (seed?.id === openId ? seed : undefined))

  const open = (next: Homework) => {
    setSeed(next)
    const state: HomeworkViewState = { homeworkView: { id: next.id, load: PAGE_LOAD } }
    void navigate({
      to: '.',
      search: true,
      params: true,
      state: (previous) => ({ ...previous, ...state }),
      resetScroll: false,
    })
  }

  const close = () => router.history.back()

  return { homework, open, close, update: setSeed }
}
