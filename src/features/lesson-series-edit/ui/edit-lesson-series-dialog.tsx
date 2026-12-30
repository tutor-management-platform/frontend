import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { PencilIcon } from 'lucide-react'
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
  DialogTrigger,
  Field,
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
import type { MeetingPlatform } from '@/shared/api'
import { isNotFoundError } from '@/shared/api'
import { useMeetingPlatforms } from '@/entities/integration'
import { LESSON_DURATIONS, MeetingLinkField, useMeetingLink } from '@/entities/lesson'
import { RepeatFields, ScheduleConflicts, useScheduleConflicts } from '@/entities/lesson-series'
import type { LessonSeries } from '@/entities/lesson-series'
import { CURRENCIES, useAllWorkspaces } from '@/entities/workspace'
import { useUpdateLessonSeries } from '../api/mutations'
import { seriesChanges, seriesFormSchema, seriesFormValues } from '../model/form'

// Sentinel for the "No workspace" select item — Base UI Select needs a value.
const NO_WORKSPACE = 'none'

interface EditLessonSeriesDialogProps {
  series: LessonSeries
  /** What the list calls this series: a series can have no title of its own. */
  name: string
}

export function EditLessonSeriesDialog({ series, name }: EditLessonSeriesDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const triggerLabel = `${t('schedule.series.edit.trigger')}: ${name}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground max-md:size-11"
            aria-label={triggerLabel}
            title={triggerLabel}
          />
        }
      >
        <PencilIcon />
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('schedule.series.edit.title')}</DialogTitle>
          <DialogDescription>
            {t('schedule.series.edit.description', { timezone: series.timezone })}
          </DialogDescription>
        </DialogHeader>
        {/* The popup unmounts when closed, so every open seeds a fresh form
            from the series as it is now. */}
        <EditLessonSeriesForm series={series} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function EditLessonSeriesForm({ series, onDone }: { series: LessonSeries; onDone: () => void }) {
  const { t, i18n } = useTranslation()
  const updateSeries = useUpdateLessonSeries(series.id)
  const conflicts = useScheduleConflicts()
  const conflictsRef = useRef<HTMLDivElement>(null)
  const { data: workspaces } = useAllWorkspaces()
  const meetingPlatforms = useMeetingPlatforms()
  const meetingLink = useMeetingLink()
  const [saved] = useState(series)
  const [initial] = useState(() => seriesFormValues(series))
  const schema = useMemo(() => seriesFormSchema(t, saved, i18n.language), [t, saved, i18n.language])

  // Keep the real values of the series selectable even if they are not offered.
  const currencyOptions = (CURRENCIES as readonly string[]).includes(initial.currency)
    ? CURRENCIES
    : [initial.currency, ...CURRENCIES]
  const durationOptions = [...new Set([...LESSON_DURATIONS, initial.durationMinutes])].sort(
    (a, b) => a - b,
  )

  const form = useForm({
    defaultValues: initial,
    validators: { onMount: schema, onChange: schema },
    // The dates found taken describe the values that were sent.
    listeners: { onChange: conflicts.clear },
    onSubmitMeta: { skipConflicts: false },
    onSubmit: async ({ value, meta: { skipConflicts } }) => {
      const changes = seriesChanges(initial, value)
      if (Object.keys(changes).length === 0) {
        onDone()
        return
      }
      try {
        await updateSeries.mutateAsync({ body: changes, skipConflicts })
        toast.success(t('schedule.series.edit.success'))
        onDone()
      } catch (error) {
        // Toasted by the mutation's onError, except for the taken dates.
        conflicts.capture(error, skipConflicts)
        if (isNotFoundError(error)) onDone()
      }
    },
  })

  // The form scrolls under its footer, so the answer can land out of sight.
  useEffect(() => {
    if (conflicts.items.length > 0) conflictsRef.current?.scrollIntoView({ block: 'nearest' })
  }, [conflicts.items])

  const generateMeeting = async (platform: MeetingPlatform) => {
    const meeting = await meetingLink.generate(platform)
    if (meeting) form.setFieldValue('meetingUrl', meeting.meetingUrl)
  }

  return (
    <form
      noValidate
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <div className="-mx-4 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
        <FieldGroup>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.Field name="time">
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>{t('schedule.create.fields.time')}</FieldLabel>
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
                      {durationOptions.map((minutes) => (
                        <SelectItem key={minutes} value={String(minutes)}>
                          {t('schedule.create.fields.durationOption', { count: minutes })}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </form.Field>
          </div>

          <form.Field name="repeat">
            {(field) => (
              <RepeatFields
                id={field.name}
                value={field.state.value}
                onChange={field.handleChange}
                error={
                  field.state.meta.isTouched ? field.state.meta.errors.at(0)?.message : undefined
                }
              />
            )}
          </form.Field>

          <form.Field name="title">
            {(field) => {
              const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
              return (
                <Field data-invalid={invalid || undefined}>
                  <FieldLabel htmlFor={field.name}>{t('schedule.create.fields.title')}</FieldLabel>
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

          <form.Field name="workspaceId">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>
                  {t('schedule.create.fields.workspace')}
                </FieldLabel>
                <Select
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
                          : ((workspaces ?? []).find((workspace) => workspace.id === value)?.name ??
                            '')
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
                      {currencyOptions.map((currency) => (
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

          <div ref={conflictsRef} className="scroll-mb-4 empty:hidden">
            <ScheduleConflicts
              items={conflicts.items}
              allTaken={conflicts.allTaken}
              action="save"
              timezone={saved.timezone}
              locale={i18n.language}
              pending={updateSeries.isPending}
              onSkip={() => void form.handleSubmit({ skipConflicts: true })}
            />
          </div>
        </FieldGroup>
      </div>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" className="max-md:h-11" />}>
          {t('common.cancel')}
        </DialogClose>
        <form.Subscribe selector={(state) => state.canSubmit}>
          {(canSubmit) => (
            <Button
              type="submit"
              className="max-md:h-11"
              disabled={!canSubmit || updateSeries.isPending || meetingLink.pending !== null}
            >
              {updateSeries.isPending && <Spinner data-icon="inline-start" />}
              {t('schedule.series.edit.submit')}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  )
}
