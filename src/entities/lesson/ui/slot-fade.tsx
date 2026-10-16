import type { ReactNode } from 'react'
import { motion, useIsPresent } from 'framer-motion'
import { slotEnterDelay, slotFadeTransition } from './motion'

export function SlotFade({ children }: { children: ReactNode }) {
  const present = useIsPresent()
  return (
    <motion.span
      className="flex"
      inert={!present}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: slotFadeTransition }}
      transition={{ ...slotFadeTransition, delay: slotEnterDelay }}
    >
      {children}
    </motion.span>
  )
}
