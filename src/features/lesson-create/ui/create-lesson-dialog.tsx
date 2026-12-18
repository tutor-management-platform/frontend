import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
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
  Textarea,
} from '@/shared/ui'
import { localDateKey, wallClockToInstant } from '@/shared/lib'
import {
  LESSON_DURATIONS,
  MeetingLinkField,
  lessonFormSchema,
  useMeetingLink,
} from '@/entities/lesson'
import { CURRENCIES, useWorkspaces, workspaceQueryOptions } from '@/entities/workspace'
import { useUserLocale } from '@/entities/user'
import { useMeetingPlatforms } from '@/entities/integration'
import type { MeetingPlatform } from '@/shared/api'
import { useCreateLesson } from '../api/mutations'

// Sentinel for the "No workspace" select item — Base UI Select needs a value.
const NO_WORKSPACE = 'none'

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
  const { t } = useTranslation()
  const locale = useUserLocale()
  const createLesson = useCreateLesson()
  const { data: workspaces } = useWorkspaces()
  const meetingPlatforms = useMeetingPlatforms()
  const meetingLink = useMeetingLink()

  const defaultValues = useMemo(
    () => ({
      date: initialDate ?? localDateKey(new Date(), timezone),
      time: initialTime ?? '12:00',
      durationMinutes: 60 as number,
      workspaceId: workspaceId ?? '',
      title: '',
      description: '',
      meetingUrl: '',
      price: '',
      currency: 'EUR' as string,
    }),
    [initialDate, initialTime, workspaceId, timezone],
  )

  const schema = useMemo(() => lessonFormSchema(t, timezone), [t, timezone])

  const form = useForm({
    defaultValues,
    validators: { onMount: schema, onChange: schema },
    onSubmit: async ({ value }) => {
      const start = wallClockToInstant(value.date, value.time, timezone)
      if (!start) return // schema already surfaced the error
      const meetingUrl = value.meetingUrl.trim()
      try {
        await createLesson.mutateAsync({
          workspaceId: workspaceId ?? (value.workspaceId || undefined),
          title: value.title.trim() || undefined,
          description: value.description.trim() || undefined,
          meetingUrl: meetingUrl || undefined,
          ...meetingLink.meetingFor(meetingUrl),
          scheduledStart: start.toISOString(),
          durationMinutes: value.durationMinutes,
          // Price and currency travel only as a pair.
          price: value.price ? value.price : undefined,
          currency: value.price ? value.currency : undefined,
        })
        toast.success(t('schedule.create.success'))
        endSession()
        onOpenChange(false)
      } catch {
        // toasted by the mutation's onError
      }
    },
  })

  const endSession = () => {
    form.reset()
    meetingLink.reset()
  }

  const generateMeeting = async (platform: MeetingPlatform) => {
    const meeting = await meetingLink.generate(platform)
    if (meeting) form.setFieldValue('meetingUrl', meeting.meetingUrl)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        if (!nextOpen) endSession()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('schedule.create.title')}</DialogTitle>
          <DialogDescription>{t('schedule.create.description', { timezone })}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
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
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('schedule.create.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => state.canSubmit}>
              {(canSubmit) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || createLesson.isPending || meetingLink.pending !== null}
                >
                  {createLesson.isPending && <Spinner data-icon="inline-start" />}
                  {t('schedule.create.submit')}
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
