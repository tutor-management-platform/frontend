import { useId } from 'react'
import type { ReactNode } from 'react'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
  RadioGroup,
  RadioGroupItem,
} from '@/shared/ui'

interface ChoiceCardsProps<Value extends string> {
  label: string
  value: Value
  onChange: (value: Value) => void
  options: readonly { value: Value; title: string; hint?: ReactNode; disabled?: boolean }[]
}

/** One of a few answers with room to explain each, such as which lessons a change is for. */
export function ChoiceCards<Value extends string>({
  label,
  value,
  onChange,
  options,
}: ChoiceCardsProps<Value>) {
  const id = useId()
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(chosen) => onChange(chosen as Value)}
    >
      {options.map((option) => (
        <FieldLabel key={option.value} htmlFor={`${id}-${option.value}`}>
          <Field orientation="horizontal" data-disabled={option.disabled || undefined}>
            <FieldContent>
              <FieldTitle>{option.title}</FieldTitle>
              {option.hint && <FieldDescription>{option.hint}</FieldDescription>}
            </FieldContent>
            <RadioGroupItem
              id={`${id}-${option.value}`}
              value={option.value}
              disabled={option.disabled}
            />
          </Field>
        </FieldLabel>
      ))}
    </RadioGroup>
  )
}
