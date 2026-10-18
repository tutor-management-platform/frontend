import { useReducedMotion } from 'framer-motion'
import type { Variants } from 'framer-motion'

// Apple-style default spring (DESIGN.md §1.7): critically damped — no
// overshoot for motion the user didn't throw. Response ~0.35s.
const spring = { type: 'spring', visualDuration: 0.35, bounce: 0 } as const

/**
 * Entrance orchestration per DESIGN.md §4: the parent staggers, children rise
 * and fade. Collapses to opacity-only when the user prefers reduced motion.
 */
export function useEntranceVariants() {
  const reducedMotion = useReducedMotion() ?? false

  const container: Variants = {
    hidden: { opacity: 0, y: reducedMotion ? 0 : 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        ...spring,
        staggerChildren: reducedMotion ? 0 : 0.06,
        delayChildren: reducedMotion ? 0 : 0.05,
      },
    },
  }

  const item: Variants = {
    hidden: { opacity: 0, y: reducedMotion ? 0 : 8 },
    visible: { opacity: 1, y: 0, transition: spring },
  }

  // The container's stagger without its own movement.
  const list: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reducedMotion ? 0 : 0.06,
        delayChildren: reducedMotion ? 0 : 0.05,
      },
    },
  }

  return { container, item, list }
}
