import { useState } from 'react'
import { RepeatIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { RepeatFields, defaultRepeat, repeatWeekdays, weekdayList } from '@/entities/lesson-series'
import type { RepeatValues } from '@/entities/lesson-series'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
} from '@/shared/ui'
import { Reveal } from './reveal'

interface RepeatChipProps {
  /** null = a single lesson. */
  value: RepeatValues | null
  onChange: (value: RepeatValues | null) => void
  /** The date of the first lesson. */
  date: string
  error?: string
}

export function RepeatChip({ value, onChange, date, error }: RepeatChipProps) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className={cn(
                'data-[popup-open]:bg-accent max-w-full rounded-full',
                !value && 'text-muted-foreground',
              )}
            />
          }
        >
          <RepeatIcon data-icon="inline-start" />
          <span className="truncate">
            {value
              ? t('schedule.repeat.chip', {
                  days: weekdayList(repeatWeekdays(value, date), i18n.language, 'short'),
                  count: value.intervalWeeks,
                })
              : t('schedule.repeat.off')}
          </span>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="max-h-(--available-height) w-80 max-w-(--available-width) gap-3 overflow-y-auto rounded-xl p-3"
        >
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="quick-repeat">{t('schedule.repeat.label')}</FieldLabel>
              <FieldDescription id="quick-repeat-hint">
                {t('schedule.repeat.hint')}
              </FieldDescription>
            </FieldContent>
            <Switch
              id="quick-repeat"
              aria-describedby="quick-repeat-hint"
              checked={value !== null}
              onCheckedChange={(checked) => onChange(checked ? defaultRepeat(date) : null)}
            />
          </Field>
          <Reveal open={value !== null}>
            {value && (
              <RepeatFields
                id="quick-repeat"
                value={value}
                onChange={onChange}
                date={date}
                error={error}
              />
            )}
          </Reveal>
        </PopoverContent>
      </Popover>
      {/* The fields show it themselves while they are in sight. */}
      {error && !open && <FieldError className="basis-full">{error}</FieldError>}
    </>
  )
}
