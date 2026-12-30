import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Switch,
  Textarea,
} from '@/shared/ui'
import { localDateKey } from '@/shared/lib'
import { LESSON_DURATIONS, MeetingLinkField, useMeetingLink } from '@/entities/lesson'
import { RepeatFields, ScheduleConflicts, defaultRepeat } from '@/entities/lesson-series'
import { CURRENCIES, useAllWorkspaces, workspaceQueryOptions } from '@/entities/workspace'
import { useUserLocale } from '@/entities/user'
import { useMeetingPlatforms } from '@/entities/integration'
import type { MeetingPlatform } from '@/shared/api'
import { useLessonSubmit } from '../api/use-lesson-submit'
import { createLessonFormSchema } from '../model/form'
import type { CreateLessonFormValues } from '../model/form'

// Sentinel for the "No workspace" select item — Base UI Select needs a value.
const NO_WORKSPACE = 'none'

const spring = { type: 'spring', visualDuration: 0.32, bounce: 0 } as const

// The fields scroll, so the taken dates may land below the visible part.
const scrollToConflicts = (node: HTMLElement | null) => node?.scrollIntoView({ block: 'nearest' })

// The parent reseeds the form for a new slot by remounting (pass a `key`
// derived from initialDate/initialTime) — a reset here would wipe the
// onMount validation state.
interface CreateLessonDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** IANA zone the wall-clock inputs are interpreted in. */
  timezone: string
  /** 'YYYY-MM-DD' — defaults to the day selected in the calendar. */
  initialDate?: string
  /** 'HH:mm' — set when the dialog opens from an empty grid slot. */
  initialTime?: string
  /** Set when opened from a workspace page: the lesson goes there, the field is locked. */
  workspaceId?: string
}

export function CreateLessonDialog({
  open,
  onOpenChange,
  timezone,
  initialDate,
  initialTime,
  workspaceId,
}: CreateLessonDialogProps) {
  const { t, i18n } = useTranslation()
  const locale = useUserLocale()
  const reducedMotion = useReducedMotion() ?? false
  const { submit, conflicts, pending } = useLessonSubmit(timezone)
  const { data: workspaces } = useAllWorkspaces()
  const meetingPlatforms = useMeetingPlatforms()
  const meetingLink = useMeetingLink()

  const defaultValues = useMemo(
    (): CreateLessonFormValues => ({
      date: initialDate ?? localDateKey(new Date(), timezone),
      time: initialTime ?? '12:00',
      durationMinutes: 60,
      workspaceId: workspaceId ?? '',
      title: '',
      description: '',
      meetingUrl: '',
      price: '',
      currency: 'EUR',
      repeat: null,
    }),
    [initialDate, initialTime, workspaceId, timezone],
  )

  const schema = useMemo(
    () => createLessonFormSchema(t, timezone, i18n.language),
    [t, timezone, i18n.language],
  )

  const form = useForm({
    defaultValues,
    validators: { onMount: schema, onChange: schema },
    listeners: { onChange: conflicts.clear },
    onSubmit: ({ value }) => create(value),
  })

  const create = async (value: CreateLessonFormValues, skipConflicts?: boolean) => {
    if (await submit(value, meetingLink.meetingFor, skipConflicts)) {
      endSession()
      onOpenChange(false)
    }
  }

  const endSession = () => {
    form.reset()
    meetingLink.reset()
    conflicts.clear()
  }

  const generateMeeting = async (platform: MeetingPlatform) => {
    const meeting = await meetingLink.generate(platform)
    if (meeting) form.setFieldValue('meetingUrl', meeting.meetingUrl)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        // The answer may list taken dates, and closing would hide that nothing was created.
        if (pending && form.state.values.repeat) return
        onOpenChange(nextOpen)
        if (!nextOpen) endSession()
      }}
    >
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('schedule.create.title')}</DialogTitle>
          <DialogDescription>{t('schedule.create.description', { timezone })}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex min-h-0 flex-col"
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <div className="-mx-4 -mt-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-6">
            <FieldGroup>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <form.Field name="date">
                  {(field) => {
                    const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                    return (
                      <Field data-invalid={invalid || undefined}>
                        <FieldLabel htmlFor={field.name}>
                          {t('schedule.create.fields.date')}
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="date"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={invalid || undefined}
                        />
                        {invalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>

                <form.Field name="time">
                  {(field) => {
                    const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                    return (
                      <Field data-invalid={invalid || undefined}>
                        <FieldLabel htmlFor={field.name}>
                          {t('schedule.create.fields.time')}
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="time"
                          step={900}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={invalid || undefined}
                        />
                        {invalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <form.Field name="durationMinutes">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>
                        {t('schedule.create.fields.duration')}
                      </FieldLabel>
                      <Select
                        value={String(field.state.value)}
                        onValueChange={(value) => field.handleChange(Number(value))}
                      >
                        <SelectTrigger id={field.name} className="w-full">
                          <SelectValue>
                            {(value: unknown) =>
                              t('schedule.create.fields.durationOption', { count: Number(value) })
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {LESSON_DURATIONS.map((minutes) => (
                            <SelectItem key={minutes} value={String(minutes)}>
                              {t('schedule.create.fields.durationOption', { count: minutes })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                </form.Field>

                <form.Field name="workspaceId">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>
                        {t('schedule.create.fields.workspace')}
                      </FieldLabel>
                      <Select
                        disabled={Boolean(workspaceId)}
                        value={field.state.value || NO_WORKSPACE}
                        onValueChange={(value) =>
                          field.handleChange(value === NO_WORKSPACE ? '' : String(value))
                        }
                      >
                        <SelectTrigger id={field.name} className="w-full">
                          <SelectValue>
                            {(value: unknown) =>
                              value === NO_WORKSPACE
                                ? t('schedule.create.fields.noWorkspace')
                                : ((workspaces ?? []).find((workspace) => workspace.id === value)
                                    ?.name ?? '')
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NO_WORKSPACE}>
                            {t('schedule.create.fields.noWorkspace')}
                          </SelectItem>
                          {(workspaces ?? []).map((workspace) => (
                            <SelectItem key={workspace.id} value={workspace.id}>
                              {workspace.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                </form.Field>
              </div>

              <form.Subscribe selector={(state) => state.values.date}>
                {(date) => (
                  <form.Field name="repeat">
                    {(field) => {
                      const repeat = field.state.value
                      return (
                        <div>
                          <Field orientation="horizontal">
                            <FieldContent>
                              <FieldLabel htmlFor={field.name}>
                                {t('schedule.repeat.label')}
                              </FieldLabel>
                              <FieldDescription id="repeat-hint">
                                {t('schedule.repeat.hint')}
                              </FieldDescription>
                            </FieldContent>
                            <Switch
                              id={field.name}
                              aria-describedby="repeat-hint"
                              checked={repeat !== null}
                              onCheckedChange={(checked) =>
                                field.handleChange(checked ? defaultRepeat(date) : null)
                              }
                            />
                          </Field>
                          <AnimatePresence initial={false}>
                            {repeat && (
                              <motion.div
                                key="repeat"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={reducedMotion ? { duration: 0.15 } : spring}
                                className="overflow-hidden"
                              >
                                <div className="bg-muted/50 mt-3 rounded-xl p-3">
                                  <RepeatFields
                                    id="repeat"
                                    value={repeat}
                                    onChange={field.handleChange}
                                    date={date}
                                    error={field.state.meta.errors[0]?.message}
                                  />
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )
                    }}
                  </form.Field>
                )}
              </form.Subscribe>

              <form.Field name="title">
                {(field) => {
                  const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                  return (
                    <Field data-invalid={invalid || undefined}>
                      <FieldLabel htmlFor={field.name}>
                        {t('schedule.create.fields.title')}
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        placeholder={t('schedule.create.fields.titlePlaceholder')}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={invalid || undefined}
                      />
                      {invalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              <form.Field name="description">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      {t('schedule.create.fields.description')}
                    </FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      rows={2}
                      placeholder={t('schedule.create.fields.descriptionPlaceholder')}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                    />
                  </Field>
                )}
              </form.Field>

              <form.Field name="meetingUrl">
                {(field) => {
                  const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                  return (
                    <Field data-invalid={invalid || undefined}>
                      <FieldLabel htmlFor={field.name}>
                        {t('schedule.create.fields.meetingUrl')}
                      </FieldLabel>
                      <MeetingLinkField
                        id={field.name}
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
                    </Field>
                  )
                }}
              </form.Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <form.Field name="price">
                  {(field) => {
                    const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                    return (
                      <Field data-invalid={invalid || undefined}>
                        <FieldLabel htmlFor={field.name}>
                          {t('schedule.create.fields.price')}
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.01"
                          placeholder="150.00"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={invalid || undefined}
                        />
                        {invalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    )
                  }}
                </form.Field>

                <form.Field name="currency">
                  {(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>
                        {t('schedule.create.fields.currency')}
                      </FieldLabel>
                      <Select
                        value={field.state.value}
                        onValueChange={(value) => field.handleChange(String(value))}
                      >
                        <SelectTrigger id={field.name} className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CURRENCIES.map((currency) => (
                            <SelectItem key={currency} value={currency}>
                              {currency}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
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

              {conflicts.items.length > 0 && (
                <div ref={scrollToConflicts} className="scroll-mb-6">
                  <ScheduleConflicts
                    items={conflicts.items}
                    allTaken={conflicts.allTaken}
                    action="create"
                    timezone={timezone}
                    locale={locale}
                    pending={pending || meetingLink.pending !== null}
                    onSkip={() => void create(form.state.values, true)}
                  />
                </div>
              )}
            </FieldGroup>
          </div>

          <DialogFooter className="shrink-0">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('schedule.create.cancel')}
            </DialogClose>
            <form.Subscribe
              selector={(state) => [state.canSubmit, state.values.repeat !== null] as const}
            >
              {([canSubmit, repeats]) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || pending || meetingLink.pending !== null}
                >
                  {pending && <Spinner data-icon="inline-start" />}
                  {t(repeats ? 'schedule.repeat.submit' : 'schedule.create.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// If the chosen workspace has a price and the price field stays empty, the
// backend fills it in — tell the user instead of copying the value into the
// field (SCHEDULE.md §7).
export function WorkspacePriceHint({
  workspaceId,
  price,
  locale,
}: {
  workspaceId: string
  price: string
  locale: string
}) {
  const { t } = useTranslation()
  const { data: workspace } = useQuery({
    ...workspaceQueryOptions(workspaceId),
    enabled: workspaceId !== '',
  })

  if (!workspaceId || price !== '' || workspace?.lessonPrice == null || !workspace.currency) {
    return null
  }

  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: workspace.currency,
  }).format(workspace.lessonPrice)

  return (
    <FieldDescription>
      {t('schedule.create.priceFromWorkspace', { price: formatted })}
    </FieldDescription>
  )
}
