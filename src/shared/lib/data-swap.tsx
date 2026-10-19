import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useEntranceVariants } from './motion'

// Exits run ~30% faster than entrances
const exit = { opacity: 0, transition: { type: 'spring', visualDuration: 0.25, bounce: 0 } } as const

interface DataSwapProps {
  state: string
  reveal?: 'block' | 'items'
  className?: string
  children: ReactNode
}

export function DataSwap({ state, reveal = 'block', className, children }: DataSwapProps) {
  const { item, list } = useEntranceVariants()

  return (
    <AnimatePresence initial={reveal === 'items'} mode="popLayout">
      <motion.div
        key={state}
        variants={reveal === 'items' ? list : item}
        initial="hidden"
        animate="visible"
        exit={exit}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
