import { motion } from 'framer-motion'
import { Button } from '@/shared/ui'

export const iconTransition = { type: 'spring', visualDuration: 0.65, bounce: 0 } as const

export const textTransition = { type: 'spring', visualDuration: 0.55, bounce: 0 } as const

export const textExitTransition = { duration: 0.25, ease: 'easeOut' } as const

export const textEnterDelay = 0.2

export const MotionButton = motion.create(Button)

export const confirmTransition = { type: 'spring', visualDuration: 0.3, bounce: 0 } as const

export const slotFadeTransition = { duration: 0.15 } as const

export const slotEnterDelay = 0.1

export const statusEnterDelay = 0.12
