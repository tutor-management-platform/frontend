import { useEffect, useState } from 'react'
import type { MouseEventHandler, Ref } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { MotionButton, confirmTransition, slotFadeTransition, textTransition } from './motion'

export function CopyMeetingUrlButton({
  url,
  className,
  ref,
  onMouseDown,
}: {
  url: string
  className?: string
  ref?: Ref<HTMLButtonElement>
  onMouseDown?: MouseEventHandler<HTMLButtonElement>
}) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const reducedMotion = useReducedMotion() ?? false
  const hidden = reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -20 }

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      toast.error(t('schedule.meeting.copyFailed'))
    }
  }

  return (
    <MotionButton
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: slotFadeTransition }}
      transition={textTransition}
      type="button"
      variant="ghost"
      size="icon-xs"
      className={className}
      aria-label={t(copied ? 'schedule.meeting.copied' : 'schedule.meeting.copy')}
      onMouseDown={onMouseDown}
      onClick={copy}
    >
      <span className="grid size-3 place-items-center">
        <AnimatePresence initial={false}>
          <motion.span
            key={copied ? 'copied' : 'copy'}
            className="col-start-1 row-start-1 flex"
            initial={hidden}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={hidden}
            transition={confirmTransition}
          >
            {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          </motion.span>
        </AnimatePresence>
      </span>
    </MotionButton>
  )
}
