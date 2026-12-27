import type { ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

/** Optional fields that unfold inside a popover. */
export function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  const reducedMotion = useReducedMotion() ?? false
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={
            reducedMotion ? { duration: 0.15 } : { type: 'spring', visualDuration: 0.32, bounce: 0 }
          }
          className="-mx-1 shrink-0 overflow-hidden px-1"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
