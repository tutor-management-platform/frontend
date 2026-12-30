import { useMemo, useState } from 'react'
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
import { isNotFoundError } from '@/shared/api'
import {
  LESSON_DURATIONS,
  MeetingLinkField,
  lessonFormSchema,
  useMeetingLink,
} from '@/entities/lesson'
import type { LessonDetails } from '@/entities/lesson'
import { CURRENCIES, useAllWorkspaces } from '@/entities/workspace'
import { useMeetingPlatforms } from '@/entities/integration'
import type { MeetingPlatform, UpdateLessonRequest } from '@/shared/api'
import { useUpdateLesson } from '../api/mutations'
import { lessonChanges, lessonFormValues } from '../model/changes'
import { SaveScopeDialog } from './save-scope-dialog'

// Sentinel for the "No workspace" select item — Base UI Select needs a value.
const NO_WORKSPACE = 'none'

interface EditLessonDialogProps {
  lesson: LessonDetails
  /** IANA zone the wall-clock inputs are interpreted in. */
  timezone: string
}

export function EditLessonDialog({ lesson, timezone }: EditLessonDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button>
            <PencilIcon data-icon="inline-start" />
            {t('schedule.edit.trigger')}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('schedule.edit.title')}</DialogTitle>
          <DialogDescription>{t('schedule.create.description', { timezone })}</DialogDescription>
        </DialogHeader>
        {/* The popup unmounts when closed, so every open seeds a fresh form
            from the lesson as it is now. */}
        <EditLessonForm lesson={lesson} timezone={timezone} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function EditLessonForm({
  lesson,
  timezone,
  onDone,
}: EditLessonDialogProps & { onDone: () => void }) {
  const { t } = useTranslation()
  const updateLesson = useUpdateLesson(lesson.id)
  const { data: workspaces } = useAllWorkspaces()
  const [initial] = useState(() => lessonFormValues(lesson, timezone))
  // What the lesson holds right now; a generated link is saved before Save.
  const [saved, setSaved] = useState(initial)
  // Changes of a series lesson, held until the tutor says which lessons they are for.
  const [scopedChanges, setScopedChanges] = useState<UpdateLessonRequest | null>(null)
  const schema = useMemo(() => lessonFormSchema(t, timezone), [t, timezone])
  const meetingPlatforms = useMeetingPlatforms()
  const meetingLink = useMeetingLink()

  // Keep the lesson's real currency selectable even if it isn't one of the
  // offered CURRENCIES — otherwise editing another field would reset it.
  const currencyOptions = (CURRENCIES as readonly string[]).includes(initial.currency)
    ? CURRENCIES
    : [initial.currency, ...CURRENCIES]

  const form = useForm({
    defaultValues: initial,
    validators: { onMount: schema, onChange: schema },
    onSubmit: async ({ value }) => {
      const changes = lessonChanges(saved, value, timezone)
      if (changes.meetingUrl) Object.assign(changes, meetingLink.meetingFor(changes.meetingUrl))
      if (Object.keys(changes).length === 0) {
        onDone()
        return
      }
      if (lesson.seriesId) {
        setScopedChanges(changes)
        return
      }
      try {
        await updateLesson.mutateAsync(changes)
        toast.success(t('schedule.edit.success'))
        onDone()
      } catch (error) {
        // Toasted by the mutation's onError. A lesson that is gone closes the
        // dialog so the details sheet can show its not-found state.
        if (isNotFoundError(error)) onDone()
      }
    },
  })

  // The lesson already exists, so a generated link is saved at once: closing
  // the dialog without Save must not lose it. In a series that would make the
  // lesson an exception behind the tutor's back, so there it waits for Save.
  const generateMeeting = async (platform: MeetingPlatform) => {
    const meeting = await meetingLink.generate(platform)
    if (!meeting) return
    form.setFieldValue('meetingUrl', meeting.meetingUrl)
    if (lesson.seriesId) return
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
  }

  return (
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
                  <FieldLabel htmlFor={field.name}>{t('schedule.create.fields.date')}</FieldLabel>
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
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <form.Field name="durationMinutes">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>{t('schedule.create.fields.duration')}</FieldLabel>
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
                <FieldLabel htmlFor={field.name}>{t('schedule.create.fields.workspace')}</FieldLabel>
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
        </div>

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
                  <FieldLabel htmlFor={field.name}>{t('schedule.create.fields.price')}</FieldLabel>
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
                <FieldLabel htmlFor={field.name}>{t('schedule.create.fields.currency')}</FieldLabel>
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
      </FieldGroup>

      <DialogFooter className="mt-6">
        <DialogClose render={<Button variant="outline" type="button" />}>
          {t('common.cancel')}
        </DialogClose>
        <form.Subscribe selector={(state) => state.canSubmit}>
          {(canSubmit) => (
            <Button
              type="submit"
              disabled={!canSubmit || updateLesson.isPending || meetingLink.pending !== null}
            >
              {updateLesson.isPending && <Spinner data-icon="inline-start" />}
              {t('schedule.edit.submit')}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>

      <SaveScopeDialog
        lesson={lesson}
        changes={scopedChanges}
        timezone={timezone}
        onClose={() => setScopedChanges(null)}
        onSaved={() => {
          setScopedChanges(null)
          onDone()
        }}
      />
    </form>
  )
}
