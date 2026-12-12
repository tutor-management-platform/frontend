import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ChevronDownIcon, VideoIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { MeetingPlatform } from '@/shared/api'
import {
  InputGroupButton,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Spinner,
} from '@/shared/ui'
import { MEETING_PLATFORMS } from '../model/meeting'
import { MeetingLabel } from './meeting-label'
import { MeetingPlatformLogo } from './meeting-platform-logo'
import { MeetingUrlInput } from './meeting-url-input'
import { SlotFade } from './slot-fade'

interface MeetingLinkFieldProps {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  invalid?: boolean
  meetings?: {
    available: Record<MeetingPlatform, boolean>
    pending: MeetingPlatform | null
    onCreate: (platform: MeetingPlatform) => void
    connect: ReactElement
  }
}

export function MeetingLinkField({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  meetings,
}: MeetingLinkFieldProps) {
  const { t } = useTranslation()
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const copyRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const awaitingRef = useRef(false)
  const sawPendingRef = useRef(false)
  const pendingPlatform = meetings?.pending ?? null
  const pending = pendingPlatform !== null
  const isEmpty = value.trim() === ''
  const creating = pendingPlatform
    ? t('schedule.meeting.creating', {
        name: t(`schedule.meeting.platforms.${pendingPlatform}`),
      })
    : ''

  const focusCopy = useCallback(() => {
    const active = document.activeElement
    const free =
      !active ||
      active === document.body ||
      active === triggerRef.current ||
      active.closest('[data-slot="dropdown-menu-content"]') !== null
    if (!free) {
      awaitingRef.current = false
      return
    }
    copyRef.current?.focus()
    awaitingRef.current = document.activeElement !== copyRef.current
  }, [])

  useEffect(() => {
    if (pending) {
      sawPendingRef.current = true
      return
    }
    if (!awaitingRef.current) return
    if (isEmpty) {
      if (!sawPendingRef.current) return
      sawPendingRef.current = false
      awaitingRef.current = false
      if (document.activeElement === document.body) triggerRef.current?.focus()
      return
    }
    sawPendingRef.current = false
    focusCopy()
  }, [pending, isEmpty, focusCopy])

  let overlay = null
  let status = null
  if (pending) {
    status = <div className="min-w-0 flex-1 truncate">{creating}</div>
  } else if (!focused && !isEmpty && URL.canParse(value.trim())) {
    overlay = <MeetingLabel url={value} />
  }

  const trigger =
    meetings && isEmpty && !pending ? (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <InputGroupButton
              ref={triggerRef}
              variant="ghost"
              size="icon-xs"
              className="text-muted-foreground hover:text-foreground aria-expanded:text-foreground w-auto gap-0.5 has-[>svg]:px-1.5"
              aria-label={t('schedule.meeting.generate')}
            />
          }
        >
          <VideoIcon aria-hidden />
          <ChevronDownIcon aria-hidden className="size-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {MEETING_PLATFORMS.map((platform) =>
            meetings.available[platform] ? (
              <DropdownMenuItem
                key={platform}
                onClick={() => {
                  if (meetings.pending) return
                  awaitingRef.current = true
                  meetings.onCreate(platform)
                }}
              >
                <MeetingPlatformLogo platform={platform} decorative className="size-4" />
                {t(`schedule.meeting.platforms.${platform}`)}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem key={platform} render={meetings.connect}>
                <MeetingPlatformLogo platform={platform} decorative className="size-4" />
                {t(`schedule.meeting.platforms.${platform}`)}
                <span className="text-muted-foreground ml-auto pl-4 text-xs">
                  {t('schedule.meeting.connect')}
                </span>
              </DropdownMenuItem>
            ),
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : undefined

  return (
    <MeetingUrlInput
      id={id}
      ref={inputRef}
      value={value}
      disabled={pending}
      overlay={overlay}
      status={status}
      liveStatus={creating}
      trailing={
        meetings ? (
          <span className="grid items-center justify-items-end empty:hidden [&>*]:col-start-1 [&>*]:row-start-1">
            <AnimatePresence initial={false}>
              {pending ? (
                <SlotFade key="spinner">
                  <Spinner aria-hidden />
                </SlotFade>
              ) : (
                trigger && <SlotFade key="trigger">{trigger}</SlotFade>
              )}
            </AnimatePresence>
          </span>
        ) : undefined
      }
      pendingMeeting={pending}
      copyRef={copyRef}
      onRemove={() => {
        onChange('')
        inputRef.current?.focus()
      }}
      onChange={(event) => {
        awaitingRef.current = false
        onChange(event.target.value)
      }}
      onFocus={() => {
        awaitingRef.current = false
        setFocused(true)
      }}
      onBlur={() => {
        setFocused(false)
        onBlur?.()
      }}
      aria-invalid={invalid || undefined}
      placeholder={
        overlay
          ? undefined
          : t(
              meetings
                ? 'schedule.meeting.pasteOrGenerate'
                : 'schedule.create.fields.meetingUrlPlaceholder',
            )
      }
    />
  )
}
