import { useReducedMotion } from 'framer-motion'
import type { Variants } from 'framer-motion'

const spring = { type: 'spring', stiffness: 260, damping: 28 } as const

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

  return { container, item }
}
