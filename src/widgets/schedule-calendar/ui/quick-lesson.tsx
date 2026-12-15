import { useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentProps, ReactNode, RefObject } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CalendarIcon, ChevronDownIcon, FolderKanbanIcon, PanelRightOpenIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  FieldError,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from '@/shared/ui'
import { isNotFoundError } from '@/shared/api'
import type { CreateLessonRequest, MeetingPlatform, MeetingResponse } from '@/shared/api'
import { cn } from '@/shared/lib/utils'
import { wallClockToInstant } from '@/shared/lib'
import {
  DurationInput,
  MeetingLinkField,
  lessonFormSchema,
  useLesson,
  useMeetingLink,
} from '@/entities/lesson'
import type { LessonDetails, LessonFormValues } from '@/entities/lesson'
import { CURRENCIES, useWorkspaces } from '@/entities/workspace'
import { useUserLocale } from '@/entities/user'
import { useMeetingPlatforms } from '@/entities/integration'
import { WorkspacePriceHint, useCreateLesson } from '@/features/lesson-create'
import { lessonChanges, lessonFormValues, useUpdateLesson } from '@/features/lesson-edit'
import { LessonStatusMenu } from '@/features/lesson-status'
import type { LessonDraft } from '../model/draft'

const NO_WORKSPACE = 'none'

const spring = { type: 'spring', visualDuration: 0.32, bounce: 0 } as const

type DraftValues = Omit<LessonDraft, 'lessonId'>

interface QuickLessonProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  anchor: ComponentProps<typeof PopoverContent>['anchor']
  timezone: string
  /** Where the draft stood when the popover opened; a new lesson or one being edited. */
  seed: LessonDraft | null
  /** Changes on every new draft so the form starts over. */
  formKey: number
  /** What the tutor changed by dragging the draft in the calendar. */
  edit?: Partial<LessonDraft> | null
  onDraftChange: (draft: DraftValues) => void
  /** Out of the way while the draft is being dragged. */
  hidden: boolean
  onOpenDetails: (lessonId: string) => void
}

export function QuickLesson({
  open,
  onOpenChange,
  anchor,
  timezone,
  seed,
  formKey,
  edit,
  onDraftChange,
  hidden,
  onOpenDetails,
}: QuickLessonProps) {
  const titleRef = useRef<HTMLInputElement>(null)
  const shared = {
    timezone,
    titleRef,
    edit,
    onDraftChange,
    onDone: () => onOpenChange(false),
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        // Dragging the draft in the calendar belongs to this form.
        const target = details.event?.target
        if (
          !next &&
          details.reason === 'outside-press' &&
          target instanceof Element &&
          target.closest('[data-lesson-draft]')
        ) {
          details.cancel()
          return
        }
        onOpenChange(next)
      }}
    >
      <PopoverContent
        anchor={anchor}
        side="right"
        align="start"
        sideOffset={10}
        collisionPadding={12}
        initialFocus={titleRef}
        className={cn(
          'w-[min(23rem,calc(100vw-1.5rem))] gap-0 rounded-2xl p-0 shadow-xl transition-opacity duration-150',
          hidden && 'pointer-events-none opacity-0',
        )}
      >
        {seed?.lessonId ? (
          <EditLesson
            key={formKey}
            lessonId={seed.lessonId}
            seed={seed}
            onOpenDetails={() => onOpenDetails(seed.lessonId ?? '')}
            {...shared}
          />
        ) : (
          seed && <CreateLesson key={formKey} seed={seed} {...shared} />
        )}
      </PopoverContent>
    </Popover>
  )
}

interface FormHostProps {
  timezone: string
  titleRef: RefObject<HTMLInputElement | null>
  edit?: Partial<LessonDraft> | null
  onDraftChange: (draft: DraftValues) => void
  onDone: () => void
  seed: LessonDraft
}

function CreateLesson({ seed, ...props }: FormHostProps) {
  const { t } = useTranslation()
  const createLesson = useCreateLesson()
  const [initial] = useState<LessonFormValues>(() => ({
    date: seed.date,
    time: seed.time,
    durationMinutes: seed.durationMinutes,
    workspaceId: '',
    title: '',
    description: '',
    meetingUrl: '',
    price: '',
    currency: 'EUR',
  }))

  return (
    <QuickLessonForm
      {...props}
      initial={initial}
      submitLabel={t('schedule.quick.create')}
      pending={createLesson.isPending}
      onSubmit={async (value, meetingFor) => {
        const start = wallClockToInstant(value.date, value.time, props.timezone)
        if (!start) return
        const meetingUrl = value.meetingUrl.trim()
        await createLesson.mutateAsync({
          workspaceId: value.workspaceId || undefined,
          title: value.title.trim() || undefined,
          description: value.description.trim() || undefined,
          meetingUrl: meetingUrl || undefined,
          ...meetingFor(meetingUrl),
          scheduledStart: start.toISOString(),
          durationMinutes: value.durationMinutes,
          price: value.price ? value.price : undefined,
          currency: value.price ? value.currency : undefined,
        })
        toast.success(t('schedule.create.success'))
      }}
    />
  )
}

function EditLesson({
  lessonId,
  onOpenDetails,
  ...props
}: FormHostProps & { lessonId: string; onOpenDetails: () => void }) {
  const lesson = useLesson(lessonId)
  if (!lesson.data) {
    return (
      <div className="flex h-24 items-center justify-center text-muted-foreground">
        <Spinner />
      </div>
    )
  }
  return <EditLessonForm lesson={lesson.data} onOpenDetails={onOpenDetails} {...props} />
}

function EditLessonForm({
  lesson,
  seed,
  onOpenDetails,
  ...props
}: FormHostProps & { lesson: LessonDetails; onOpenDetails: () => void }) {
  const { t } = useTranslation()
  const updateLesson = useUpdateLesson(lesson.id)
  // What the lesson holds right now; a generated link is saved before Save.
  const [saved, setSaved] = useState(() => lessonFormValues(lesson, props.timezone))
  // The draft may already sit somewhere else: it was dragged before the form opened.
  const [initial] = useState(() => ({
    ...saved,
    date: seed.date,
    time: seed.time,
    durationMinutes: seed.durationMinutes,
  }))

  return (
    <QuickLessonForm
      {...props}
      initial={initial}
      currencies={
        (CURRENCIES as readonly string[]).includes(saved.currency)
          ? CURRENCIES
          : [saved.currency, ...CURRENCIES]
      }
      submitLabel={t('schedule.quick.save')}
      pending={updateLesson.isPending}
      chips={<LessonStatusMenu lesson={lesson} />}
      aside={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('schedule.quick.details')}
          className="-mt-1 -mr-1 shrink-0 text-muted-foreground"
          onClick={onOpenDetails}
        >
          <PanelRightOpenIcon />
        </Button>
      }
      onMeeting={async (meeting) => {
        try {
          await updateLesson.mutateAsync({
            meetingUrl: meeting.meetingUrl,
            meetingPlatform: meeting.meetingPlatform,
            meetingId: meeting.meetingId,
          })
          setSaved((current) => ({ ...current, meetingUrl: meeting.meetingUrl }))
          toast.success(t('schedule.meeting.saved'))
        } catch {
          // Toasted by the mutation's onError; Save still sends the link with its meeting.
        }
      }}
      onSubmit={async (value, meetingFor) => {
        const changes = lessonChanges(saved, value, props.timezone)
        if (changes.meetingUrl) Object.assign(changes, meetingFor(changes.meetingUrl))
        if (Object.keys(changes).length === 0) return
        await updateLesson.mutateAsync(changes)
        toast.success(t('schedule.edit.success'))
      }}
    />
  )
}

function QuickLessonForm({
  timezone,
  titleRef,
  edit,
  onDraftChange,
  onDone,
  initial,
  currencies = CURRENCIES,
  submitLabel,
  pending,
  aside,
  chips,
  onMeeting,
  onSubmit,
}: Omit<FormHostProps, 'seed'> & {
  initial: LessonFormValues
  currencies?: readonly string[]
  submitLabel: string
  pending: boolean
  aside?: ReactNode
  /** Extra chips after the workspace one; they act on the saved lesson right away. */
  chips?: ReactNode
  /** Called once a generated meeting link is in the field. */
  onMeeting?: (meeting: MeetingResponse) => Promise<void>
  onSubmit: (
    value: LessonFormValues,
    meetingFor: (meetingUrl: string) => Pick<CreateLessonRequest, 'meetingPlatform' | 'meetingId'>,
  ) => Promise<void>
}) {
  const { t } = useTranslation()
  const locale = useUserLocale()
  const reducedMotion = useReducedMotion() ?? false
  const { data: workspaces } = useWorkspaces()
  const meetingPlatforms = useMeetingPlatforms()
  const meetingLink = useMeetingLink()
  const [more, setMore] = useState(() => Boolean(initial.price || initial.description))
  const schema = useMemo(() => lessonFormSchema(t, timezone), [t, timezone])

  const form = useForm({
    defaultValues: initial,
    validators: { onMount: schema, onChange: schema },
    onSubmit: async ({ value }) => {
      try {
        await onSubmit(value, meetingLink.meetingFor)
        onDone()
      } catch (error) {
        // Toasted by the mutation's onError. A lesson deleted elsewhere is gone
        // from the calendar too, so there is nothing left to edit.
        if (isNotFoundError(error)) onDone()
      }
    },
  })

  const generateMeeting = async (platform: MeetingPlatform) => {
    const meeting = await meetingLink.generate(platform)
    if (!meeting) return
    form.setFieldValue('meetingUrl', meeting.meetingUrl)
    await onMeeting?.(meeting)
  }

  useEffect(() => {
    if (edit?.date) form.setFieldValue('date', edit.date)
    if (edit?.time) form.setFieldValue('time', edit.time)
    if (edit?.durationMinutes) form.setFieldValue('durationMinutes', edit.durationMinutes)
  }, [edit, form])

  // The calendar shows the lesson being written as a live draft block.
  const values = useStore(form.store, (state) => state.values)
  useEffect(() => {
    onDraftChange({
      date: values.date,
      time: values.time,
      durationMinutes: values.durationMinutes,
      title: values.title,
    })
  }, [values.date, values.time, values.durationMinutes, values.title, onDraftChange])

  const workspaceName = (id: string) =>
    (workspaces ?? []).find((workspace) => workspace.id === id)?.name

  return (
    <form
      noValidate
      className="flex flex-col gap-3 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <div className="flex items-start gap-2">
        <form.Field name="title">
          {(field) => (
            <input
              ref={titleRef}
              name={field.name}
              aria-label={t('schedule.create.fields.title')}
              placeholder={t('schedule.quick.titlePlaceholder')}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
              className="w-full min-w-0 bg-transparent text-lg font-semibold tracking-tight outline-none placeholder:text-muted-foreground/50"
            />
          )}
        </form.Field>
        {aside}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Popover>
          <form.Subscribe
            selector={(state) =>
              [state.values.date, state.values.time, state.values.durationMinutes] as const
            }
          >
            {([date, time, duration]) => (
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="rounded-full data-[popup-open]:bg-accent"
                  />
                }
              >
                <CalendarIcon data-icon="inline-start" />
                {whenLabel(date, time, duration, timezone, locale)}
              </PopoverTrigger>
            )}
          </form.Subscribe>
          <PopoverContent align="start" className="w-64 gap-3 rounded-xl p-3">
            <div className="grid grid-cols-2 gap-2">
              <form.Field name="date">
                {(field) => (
                  <Input
                    type="date"
                    aria-label={t('schedule.create.fields.date')}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    className="col-span-2"
                  />
                )}
              </form.Field>
              <form.Field name="time">
                {(field) => (
                  <Input
                    type="time"
                    step={900}
                    aria-label={t('schedule.create.fields.time')}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </form.Field>
              <form.Subscribe selector={(state) => [state.values.date, state.values.time] as const}>
                {([date, time]) => (
                  <form.Field name="durationMinutes">
                    {(field) => (
                      <DurationInput
                        aria-label={t('schedule.create.fields.duration')}
                        value={field.state.value}
                        onChange={field.handleChange}
                        endFor={(minutes) => endLabel(date, time, minutes, timezone, locale)}
                      />
                    )}
                  </form.Field>
                )}
              </form.Subscribe>
            </div>
          </PopoverContent>
        </Popover>

        <form.Field name="workspaceId">
          {(field) => (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className={cn(
                      'rounded-full data-[popup-open]:bg-accent',
                      !field.state.value && 'text-muted-foreground',
                    )}
                  />
                }
              >
                <FolderKanbanIcon data-icon="inline-start" />
                {workspaceName(field.state.value) ?? t('schedule.create.fields.noWorkspace')}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-48">
                <DropdownMenuRadioGroup
                  value={field.state.value || NO_WORKSPACE}
                  onValueChange={(value) =>
                    field.handleChange(value === NO_WORKSPACE ? '' : String(value))
                  }
                >
                  <DropdownMenuRadioItem value={NO_WORKSPACE} closeOnClick>
                    {t('schedule.create.fields.noWorkspace')}
                  </DropdownMenuRadioItem>
                  {(workspaces ?? []).map((workspace) => (
                    <DropdownMenuRadioItem key={workspace.id} value={workspace.id} closeOnClick>
                      {workspace.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </form.Field>
        {chips}
      </div>

      <form.Subscribe
        selector={(state) => [
          ...(state.fieldMeta.date?.errors ?? []),
          ...(state.fieldMeta.time?.errors ?? []),
        ]}
      >
        {(errors) => errors.length > 0 && <FieldError errors={errors} />}
      </form.Subscribe>

      <form.Field name="meetingUrl">
        {(field) => {
          const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
          return (
            <div className="flex flex-col gap-1.5">
              <MeetingLinkField
                id="quick-meeting-url"
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                invalid={invalid}
                meetings={{
                  available: meetingPlatforms,
                  pending: meetingLink.pending,
                  onCreate: generateMeeting,
                  connect: <Link to="/settings/integrations" />,
                }}
              />
              {invalid && <FieldError errors={field.state.meta.errors} />}
            </div>
          )
        }}
      </form.Field>

      <AnimatePresence initial={false}>
        {more && (
          <motion.div
            key="more"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reducedMotion ? { duration: 0.15 } : spring}
            className="-mx-1 overflow-hidden px-1"
          >
            <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-2">
              <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                <form.Field name="price">
                  {(field) => (
                    <Input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      aria-label={t('schedule.create.fields.price')}
                      placeholder={t('schedule.create.fields.price')}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      className="bg-background"
                    />
                  )}
                </form.Field>
                <form.Field name="currency">
                  {(field) => (
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => field.handleChange(String(value))}
                    >
                      <SelectTrigger
                        aria-label={t('schedule.create.fields.currency')}
                        className="w-full bg-background"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {currencies.map((currency) => (
                          <SelectItem key={currency} value={currency}>
                            {currency}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </form.Field>
              </div>
              <form.Subscribe
                selector={(state) => [state.values.workspaceId, state.values.price] as const}
              >
                {([workspaceId, price]) => (
                  <WorkspacePriceHint workspaceId={workspaceId} price={price} locale={locale} />
                )}
              </form.Subscribe>
              <form.Field name="description">
                {(field) => (
                  <Textarea
                    rows={3}
                    aria-label={t('schedule.create.fields.description')}
                    placeholder={t('schedule.create.fields.descriptionPlaceholder')}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    className="resize-none bg-background"
                  />
                )}
              </form.Field>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={more}
          onClick={() => setMore((value) => !value)}
          className="-ml-2 text-muted-foreground"
        >
          {more ? t('schedule.quick.fewerOptions') : t('schedule.quick.moreOptions')}
          <ChevronDownIcon
            data-icon="inline-end"
            className={cn('transition-transform duration-200', more && 'rotate-180')}
          />
        </Button>
        <form.Subscribe selector={(state) => state.canSubmit}>
          {(canSubmit) => (
            <Button
              type="submit"
              size="sm"
              disabled={!canSubmit || pending || meetingLink.pending !== null}
            >
              {pending && <Spinner data-icon="inline-start" />}
              {submitLabel}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}

function whenLabel(
  date: string,
  time: string,
  durationMinutes: number,
  timezone: string,
  locale: string,
) {
  const start = wallClockToInstant(date, time, timezone)
  if (!start) return `${date} ${time}`
  const end = new Date(start.getTime() + durationMinutes * 60_000)
  const day = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: timezone,
  }).format(start)
  const range = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: timezone,
  }).formatRange(start, end)
  return `${day} · ${range}`
}

function endLabel(
  date: string,
  time: string,
  durationMinutes: number,
  timezone: string,
  locale: string,
) {
  const start = wallClockToInstant(date, time, timezone)
  if (!start) return ''
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  }).format(new Date(start.getTime() + durationMinutes * 60_000))
}
