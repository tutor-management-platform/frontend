import { useState } from 'react'
import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompleteTrigger,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from '@/shared/ui'
import { LESSON_DURATIONS } from '../model/form'

const PRESETS = LESSON_DURATIONS.map(String)

interface DurationInputProps {
  value: number
  onChange: (minutes: number) => void
  /** Where a lesson of that length would end, shown next to each preset. */
  endFor?: (minutes: number) => string
  'aria-label'?: string
}

// Any number of minutes can be typed; the list offers the usual lengths.
export function DurationInput({ value, onChange, endFor, ...props }: DurationInputProps) {
  const { t } = useTranslation()
  const [text, setText] = useState(String(value))
  const [shown, setShown] = useState(value)
  if (value !== shown) {
    setShown(value)
    setText(String(value))
  }

  const change = (next: string) => {
    const digits = next.replace(/\D/g, '').slice(0, 3)
    setText(digits)
    const minutes = Number(digits)
    if (minutes > 0) {
      setShown(minutes)
      onChange(minutes)
    }
  }

  return (
    <Autocomplete items={PRESETS} mode="none" openOnInputClick value={text} onValueChange={change}>
      <InputGroup>
        <AutocompleteInput
          render={<InputGroupInput inputMode="numeric" className="tabular-nums" {...props} />}
          onBlur={() => setText(String(value))}
        />
        <InputGroupAddon align="inline-end" className="gap-0.5">
          <InputGroupText>{t('schedule.quick.minutes')}</InputGroupText>
          <AutocompleteTrigger
            render={<InputGroupButton size="icon-xs" aria-label={t('schedule.quick.durations')} />}
          >
            <ChevronDownIcon />
          </AutocompleteTrigger>
        </InputGroupAddon>
      </InputGroup>
      <AutocompleteContent className="w-auto min-w-44">
        <AutocompleteList>
          {(minutes: string) => (
            <AutocompleteItem key={minutes} value={minutes}>
              <span className="tabular-nums">
                {t('schedule.create.fields.durationOption', { count: Number(minutes) })}
              </span>
              {endFor && (
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                  {endFor(Number(minutes))}
                </span>
              )}
              <CheckIcon
                className={minutes === text ? 'size-3.5' : 'invisible size-3.5'}
                aria-hidden
              />
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  )
}
