import type { LucideIcon } from 'lucide-react'
import type { Variants } from 'framer-motion'
import { useReducedMotion } from 'framer-motion'
import { BanknoteIcon, CreditCardIcon, LandmarkIcon } from 'lucide-react'
import type { PaymentMethod } from '@/entities/payment'
import { formatDate } from '@/shared/lib'

export const METHOD_ICONS: Record<PaymentMethod, LucideIcon> = {
  CASH: BanknoteIcon,
  CARD: CreditCardIcon,
  BANK_TRANSFER: LandmarkIcon,
}

export function formatMonth(month: string, currentMonth: string, locale: string): string {
  const sameYear = month.slice(0, 4) === currentMonth.slice(0, 4)
  return formatDate(`${month}-01`, 'UTC', locale, sameYear ? { month: 'long' } : { month: 'long', year: 'numeric' })
}

// Month switching slides the way the user paged: back comes in from the left.
// The old month leaves before the new one arrives, so the two never blur together;
// critically damped, opacity only with reduced motion.
export function useMonthSlide(distance: number): Variants {
  const shift = useReducedMotion() ? 0 : distance
  return {
    enter: (direction: number) => ({ opacity: 0, x: direction * shift }),
    center: {
      opacity: 1,
      x: 0,
      transition: { type: 'spring', visualDuration: 0.3, bounce: 0, delay: 0.1 },
    },
    exit: (direction: number) => ({
      opacity: 0,
      x: -direction * shift,
      transition: { duration: 0.12, ease: [0.22, 1, 0.36, 1] },
    }),
  }
}
