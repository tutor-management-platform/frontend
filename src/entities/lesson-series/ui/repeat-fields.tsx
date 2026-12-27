import { useTranslation } from 'react-i18next'
import {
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
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui'
import type { Weekday } from '@/shared/api'
import { WEEKDAYS } from '../model/dates'
import { REPEAT_INTERVALS, repeatDates, repeatWeekdays } from '../model/repeat'
import type { RepeatValues } from '../model/repeat'
import { formatDay, orderedWeekdays, weekdayName } from '../model/rule-text'

interface RepeatFieldsProps {
  /** Prefix of the input ids. */
  id: string
  value: RepeatValues
  onChange: (value: RepeatValues) => void
  /** The date of the first lesson. Absent for a saved series, which always ends on a date. */
  date?: string
  error?: string
}

export function RepeatFields({ id, value, onChange, date, error }: RepeatFieldsProps) {
  const { t, i18n } = useTranslation()
  const weekdays = repeatWeekdays(value, date ?? '')
  const endLabel = value.ends === 'on' ? 'endDate' : 'lessonCount'
  const endId = `${id}-end`

  const chooseWeekdays = (chosen: Weekday[]) => {
    // A series needs a day, so the last pressed one stays pressed.
    if (chosen.length > 0) {
      onChange({ ...value, weekdays: WEEKDAYS.filter((day) => chosen.includes(day)) })
    }
  }

  return (
    <FieldGroup className="gap-4">
      <Field>
        <FieldLabel id={`${id}-weekdays`}>{t('schedule.repeat.weekdays')}</FieldLabel>
        <ToggleGroup
          multiple
          aria-labelledby={`${id}-weekdays`}
          spacing={1}
          className="grid w-full grid-cols-7"
          value={weekdays}
          onValueChange={(chosen) => chooseWeekdays(chosen as Weekday[])}
        >
          {orderedWeekdays(i18n.language).map((weekday) => (
            <ToggleGroupItem
              key={weekday}
              value={weekday}
              variant="outline"
              aria-label={weekdayName(weekday, i18n.language, 'long')}
              className="bg-background aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground min-w-0 px-0 text-xs max-md:h-11"
            >
              {weekdayName(weekday, i18n.language, 'short')}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field>
        <FieldLabel htmlFor={`${id}-interval`}>{t('schedule.repeat.interval')}</FieldLabel>
        <Select
          value={String(value.intervalWeeks)}
          onValueChange={(weeks) => onChange({ ...value, intervalWeeks: Number(weeks) })}
        >
          <SelectTrigger id={`${id}-interval`} className="bg-background w-full">
            <SelectValue>
              {(weeks: unknown) => t('schedule.repeat.intervalOption', { count: Number(weeks) })}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {REPEAT_INTERVALS.map((weeks) => (
              <SelectItem key={weeks} value={String(weeks)}>
                {t('schedule.repeat.intervalOption', { count: weeks })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field data-invalid={error ? true : undefined}>
        {date === undefined ? (
          <FieldLabel htmlFor={endId}>{t('schedule.repeat.endDate')}</FieldLabel>
        ) : (
          <>
            <FieldLabel id={`${id}-ends`}>{t('schedule.repeat.ends')}</FieldLabel>
            <ToggleGroup
              aria-labelledby={`${id}-ends`}
              className="w-full *:flex-1 max-md:*:h-11"
              value={[value.ends]}
              onValueChange={(chosen) => {
                const ends = chosen.at(0) as RepeatValues['ends'] | undefined
                if (ends) onChange({ ...value, ends })
              }}
            >
              <ToggleGroupItem value="on" variant="outline" className="bg-background">
                {t('schedule.repeat.endsOn')}
              </ToggleGroupItem>
              <ToggleGroupItem value="after" variant="outline" className="bg-background">
                {t('schedule.repeat.endsAfter')}
              </ToggleGroupItem>
            </ToggleGroup>
          </>
        )}
        <Input
          id={endId}
          className="bg-background"
          aria-label={date === undefined ? undefined : t(`schedule.repeat.${endLabel}`)}
          aria-invalid={error ? true : undefined}
          {...(value.ends === 'on'
            ? {
                type: 'date',
                value: value.endDate,
                onChange: (event) => onChange({ ...value, endDate: event.target.value }),
              }
            : {
                type: 'number',
                inputMode: 'numeric',
                min: 1,
                value: value.lessonCount,
                onChange: (event) => onChange({ ...value, lessonCount: event.target.value }),
              })}
        />
        {error ? (
          <FieldError>{error}</FieldError>
        ) : (
          date !== undefined && <RepeatSummary value={value} date={date} />
        )}
      </Field>
    </FieldGroup>
  )
}

function RepeatSummary({ value, date }: { value: RepeatValues; date: string }) {
  const { t, i18n } = useTranslation()
  const dates = repeatDates(value, date)
  const first = dates.at(0)
  const last = dates.at(-1)
  if (!first || !last) return null
  return (
    <FieldDescription aria-live="polite">
      {t('schedule.repeat.summary', {
        count: dates.length,
        first: formatDay(first, i18n.language),
        last: formatDay(last, i18n.language),
      })}
    </FieldDescription>
  )
}
