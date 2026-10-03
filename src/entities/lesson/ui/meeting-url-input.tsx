import type { ComponentProps } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { LinkIcon } from 'lucide-react'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui'
import { isGoogleMeetUrl } from '../model/meeting'
import { GoogleMeetLogo } from './google-meet-logo'

// The addon always holds an icon, so recognising a link never shifts the
// text: the neutral link icon gives way to the Meet logo once the URL is a
// Meet one. Both sit in one grid cell and cross-fade; `initial={false}` keeps
// a pre-filled link from animating when the form opens.
export function MeetingUrlInput({ value, ...props }: ComponentProps<'input'> & { value: string }) {
  const reducedMotion = useReducedMotion() ?? false
  const isMeet = isGoogleMeetUrl(value)
  const hidden = reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -20 }

  return (
    <InputGroup>
      <InputGroupAddon>
        <span className="grid size-4 place-items-center">
          <AnimatePresence initial={false}>
            <motion.span
              key={isMeet ? 'meet' : 'link'}
              className="col-start-1 row-start-1 flex"
              initial={hidden}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={hidden}
              transition={{ type: 'spring', visualDuration: 0.3, bounce: 0 }}
            >
              {isMeet ? (
                <GoogleMeetLogo className="size-4" />
              ) : (
                <LinkIcon aria-hidden className="size-4" />
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </InputGroupAddon>
      <InputGroupInput type="url" inputMode="url" value={value} {...props} />
    </InputGroup>
  )
}
