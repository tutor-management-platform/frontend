import type { PointerEvent as ReactPointerEvent } from 'react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'
import { useSidebar } from '@/shared/ui'

export const SIDEBAR_WIDTH_STORAGE_KEY = 'lumen:sidebar-width'
export const SIDEBAR_MIN_WIDTH = 200
export const SIDEBAR_MAX_WIDTH = 340
// Dragging past this point snaps the sidebar into icon-collapsed mode.
const COLLAPSE_AT = 140
const CLICK_SLOP = 4

export function clampSidebarWidth(width: number) {
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width))
}

// Apple-style soft boundary (apple-design skill §9): past the limit the
// sidebar follows less and less instead of stopping dead.
function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

function softSidebarWidth(pointerX: number) {
  if (pointerX > SIDEBAR_MAX_WIDTH) {
    return SIDEBAR_MAX_WIDTH + rubberband(pointerX - SIDEBAR_MAX_WIDTH, SIDEBAR_MAX_WIDTH)
  }
  if (pointerX < SIDEBAR_MIN_WIDTH) {
    return SIDEBAR_MIN_WIDTH - rubberband(SIDEBAR_MIN_WIDTH - pointerX, SIDEBAR_MIN_WIDTH)
  }
  return pointerX
}

interface DragSession {
  startX: number
  lastX: number
  moved: boolean
  wrapper: HTMLElement
  open: boolean
}

// Drag the sidebar edge to resize; drag far left to collapse, back out to
// expand. A plain click still toggles. Width is written straight to the
// `--sidebar-width` var on the wrapper (no re-render per pointer move) and
// persisted on release.
export function SidebarResizeHandle({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { open, setOpen, toggleSidebar } = useSidebar()
  const sessionRef = useRef<DragSession | null>(null)

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    const wrapper = event.currentTarget.closest<HTMLElement>('[data-slot="sidebar-wrapper"]')
    if (!wrapper) return
    sessionRef.current = { startX: event.clientX, lastX: event.clientX, moved: false, wrapper, open }
    wrapper.setAttribute('data-resizing', 'true')
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = sessionRef.current
    if (!drag) return
    if (Math.abs(event.clientX - drag.startX) > CLICK_SLOP) drag.moved = true
    if (!drag.moved) return

    const pointerX = event.clientX - drag.wrapper.getBoundingClientRect().left
    drag.lastX = pointerX
    if (pointerX < COLLAPSE_AT) {
      if (drag.open) {
        setOpen(false)
        drag.open = false
      }
      return
    }
    if (!drag.open) {
      setOpen(true)
      drag.open = true
    }
    drag.wrapper.style.setProperty('--sidebar-width', `${softSidebarWidth(pointerX)}px`)
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = sessionRef.current
    if (!drag) return
    sessionRef.current = null
    drag.wrapper.removeAttribute('data-resizing')
    event.currentTarget.releasePointerCapture(event.pointerId)

    if (!drag.moved) {
      toggleSidebar()
      return
    }
    if (drag.open) {
      // Settle back inside the bounds; the width transition (re-enabled once
      // data-resizing is gone) eases the rubber-banded overshoot home.
      const width = clampSidebarWidth(drag.lastX)
      drag.wrapper.style.setProperty('--sidebar-width', `${width}px`)
      try {
        localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, width.toString())
      } catch {
        // Storage unavailable (privacy mode) — resize still works for the session.
      }
    }
  }

  return (
    <button
      type="button"
      aria-label={t('workspace.sidebar.resize')}
      title={t('workspace.sidebar.resize')}
      tabIndex={-1}
      data-slot="sidebar-resize-handle"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className={cn(
        'group/resize absolute inset-y-0 -right-2 z-20 hidden w-4 cursor-col-resize touch-none items-center justify-center outline-none md:flex',
        className,
      )}
    >
      <span
        aria-hidden
        className="h-full w-0.5 rounded-full bg-transparent transition-colors duration-150 group-hover/resize:bg-sidebar-border group-active/resize:bg-primary/40"
      />
    </button>
  )
}
