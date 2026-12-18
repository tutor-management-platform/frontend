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
} from '@/shared/ui'

interface TimezoneInputProps {
  id: string
  value: string
  timezones: readonly string[]
  invalid?: boolean
  onChange: (timezone: string) => void
  onBlur: () => void
}

// Typing narrows the list ("new york" finds America/New_York); only a zone from
// the list is committed, and leaving the field restores the committed one.
// While the text still reads the committed zone, the whole list is shown.
export function TimezoneInput({ id, value, timezones, invalid, onChange, onBlur }: TimezoneInputProps) {
  const { t } = useTranslation()
  const [text, setText] = useState(value)
  const [shown, setShown] = useState(value)
  if (value !== shown) {
    setShown(value)
    setText(value)
  }

  const matches = (zone: string, query: string) =>
    query === value || zone.toLowerCase().includes(query.trim().toLowerCase().replaceAll(' ', '_'))

  const change = (next: string) => {
    setText(next)
    if (timezones.includes(next)) onChange(next)
  }

  return (
    <Autocomplete
      items={timezones as string[]}
      filter={matches}
      openOnInputClick
      value={text}
      onValueChange={change}
    >
      <InputGroup>
        <AutocompleteInput
          render={<InputGroupInput id={id} aria-invalid={invalid || undefined} />}
          onBlur={() => {
            setText(value)
            onBlur()
          }}
        />
        <InputGroupAddon align="inline-end">
          <AutocompleteTrigger
            render={
              <InputGroupButton size="icon-xs" aria-label={t('settings.profile.fields.timezones')} />
            }
          >
            <ChevronDownIcon />
          </AutocompleteTrigger>
        </InputGroupAddon>
      </InputGroup>
      <AutocompleteContent>
        <AutocompleteList>
          {(zone: string) => (
            <AutocompleteItem key={zone} value={zone}>
              <span className="truncate">{zone.replaceAll('_', ' ')}</span>
              <CheckIcon
                className={zone === value ? 'ml-auto size-3.5' : 'invisible ml-auto size-3.5'}
                aria-hidden
              />
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  )
}
