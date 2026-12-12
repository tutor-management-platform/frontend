import { useState } from 'react'
import type { ComponentProps, ReactNode, Ref } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { LinkIcon, XIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui'
import { cn } from '@/shared/lib/utils'
import { meetingPlatformOf } from '../model/meeting'
import { CopyMeetingUrlButton } from './copy-meeting-url-button'
import { MeetingPlatformLogo } from './meeting-platform-logo'
import {
  MotionButton,
  iconTransition,
  slotFadeTransition,
  statusEnterDelay,
  textEnterDelay,
  textExitTransition,
  textTransition,
} from './motion'

interface MeetingUrlInputProps extends ComponentProps<'input'> {
  value: string
  overlay?: ReactNode
  status?: ReactNode
  liveStatus?: string
  pendingMeeting?: boolean
  trailing?: ReactNode
  copyRef?: Ref<HTMLButtonElement>
  onRemove?: () => void
}

// The addon always holds an icon, so recognising a link never shifts the
// text: the neutral link icon gives way to the platform logo once the URL is a
// Meet or Zoom one. They sit in one grid cell and cross-fade; `initial={false}`
// keeps a pre-filled link from animating when the form opens.
export function MeetingUrlInput({
  value,
  overlay,
  status,
  liveStatus,
  pendingMeeting,
  trailing,
  copyRef,
  onRemove,
  className,
  ...props
}: MeetingUrlInputProps) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const platform = meetingPlatformOf(value)
  const isEmpty = value.trim() === ''
  const hidden = reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -20 }
  const layerBelow = { opacity: 0, y: reducedMotion ? 0 : 4 }
  const layerAbove = { opacity: 0, y: reducedMotion ? 0 : -4 }
  const instant = { duration: 0 }
  const signature = `${Boolean(status)}${Boolean(overlay)}`
  const [previous, setPrevious] = useState({ signature, status: Boolean(status), fade: false })
  if (previous.signature !== signature) {
    setPrevious({
      signature,
      status: Boolean(status),
      fade: previous.status && !status && Boolean(overlay),
    })
  }
  const fadePretty = previous.fade

  return (
    <div className="relative">
      <span role="status" className="sr-only">
        {liveStatus}
      </span>
      <InputGroup
        className={cn(
          'transition-[background-color,border-color] duration-200 ease-in-out',
          pendingMeeting && 'has-disabled:opacity-100',
        )}
      >
        <InputGroupAddon>
          <span className="grid size-4 place-items-center">
            <AnimatePresence initial={false}>
              <motion.span
                key={platform ?? 'link'}
                className="col-start-1 row-start-1 flex"
                initial={hidden}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={hidden}
                transition={iconTransition}
              >
                {platform ? (
                  <MeetingPlatformLogo platform={platform} className="size-4" />
                ) : (
                  <LinkIcon aria-hidden className="size-4" />
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </InputGroupAddon>
        <div className="relative h-full min-w-0 flex-1">
          <InputGroupInput
            type="url"
            inputMode="url"
            value={value}
            className={cn(
              'h-full w-full px-1.5 text-ellipsis transition-none',
              (overlay || status) && 'caret-foreground text-transparent disabled:text-transparent',
              'placeholder:transition-colors placeholder:duration-150',
              status && 'placeholder:text-transparent',
              className,
            )}
            {...props}
          />
          <AnimatePresence initial={false}>
            {status && (
              <motion.div
                key="status"
                aria-hidden
                className="text-muted-foreground pointer-events-none absolute inset-0 flex items-center gap-2 px-1.5 text-base md:text-sm"
                initial={layerBelow}
                animate={{ opacity: 1, y: 0 }}
                exit={{ ...layerAbove, transition: textExitTransition }}
                transition={{ ...textTransition, delay: statusEnterDelay }}
              >
                {status}
              </motion.div>
            )}
            {!status && overlay && (
              <motion.div
                key="pretty"
                aria-hidden
                className="pointer-events-none absolute inset-0 flex items-center gap-2 px-1.5 text-base md:text-sm"
                initial={fadePretty ? layerBelow : false}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: instant }}
                transition={{ ...textTransition, delay: textEnterDelay }}
              >
                {overlay}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {(!isEmpty || trailing) && (
          <InputGroupAddon align="inline-end">
            {trailing}
            <AnimatePresence initial={false} mode="popLayout">
              {!isEmpty && (
                <CopyMeetingUrlButton
                  key="copy"
                  ref={copyRef}
                  url={value.trim()}
                  onMouseDown={(event) => event.preventDefault()}
                />
              )}
              {!isEmpty && onRemove && (
                <MotionButton
                  key="remove"
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t('schedule.meeting.remove')}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: slotFadeTransition }}
                  transition={textTransition}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={onRemove}
                >
                  <XIcon aria-hidden />
                </MotionButton>
              )}
            </AnimatePresence>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  )
}
