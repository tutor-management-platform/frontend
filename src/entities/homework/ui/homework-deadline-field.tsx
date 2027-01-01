import { useTranslation } from 'react-i18next'
import { XIcon } from 'lucide-react'

import { Button, Field, FieldError, FieldLabel, Input } from '@/shared/ui'
import { DEFAULT_DUE_TIME, NO_DEADLINE } from '../model/deadline'
import type { DeadlineValue } from '../model/deadline'

interface HomeworkDeadlineFieldProps {
  id: string
  value: DeadlineValue
  onChange: (value: DeadlineValue) => void
  onBlur: () => void
  error?: string
}

// Date + time of a deadline on the tutor's wall clock. Picking a date fills in
// the end of the day; the cross removes the deadline altogether.
export function HomeworkDeadlineField({
  id,
  value,
  onChange,
  onBlur,
  error,
}: HomeworkDeadlineFieldProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
        <Field>
          <FieldLabel htmlFor={`${id}-date`}>{t('homeworks.create.fields.dueDate')}</FieldLabel>
          <Input
            id={`${id}-date`}
            type="date"
            value={value.date}
            onBlur={onBlur}
            onChange={(event) => {
              const date = event.target.value
              // A half-typed date reads as '': keep the chosen time for when it is complete.
              onChange(
                date
                  ? { date, time: value.time || DEFAULT_DUE_TIME }
                  : { date: '', time: value.time },
              )
            }}
          />
        </Field>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor={`${id}-time`}>{t('homeworks.create.fields.dueTime')}</FieldLabel>
          <Input
            id={`${id}-time`}
            type="time"
            value={value.time}
            disabled={!value.date}
            onBlur={onBlur}
            onChange={(event) => onChange({ ...value, time: event.target.value })}
            aria-invalid={error ? true : undefined}
          />
        </Field>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={!value.date}
          aria-label={t('homeworks.create.fields.removeDueDate')}
          onClick={() => onChange(NO_DEADLINE)}
        >
          <XIcon />
        </Button>
      </div>
      {error && <FieldError errors={[{ message: error }]} />}
    </div>
  )
}
