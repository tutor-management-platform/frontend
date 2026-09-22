import { useTranslation } from 'react-i18next'

import type { MaterialCategoryColor } from '@/entities/material-category'
import { CATEGORY_COLORS, categoryColorVar } from '@/entities/material-category'
import { RadioGroup, RadioGroupItem } from '@/shared/ui'

interface CategoryColorPickerProps {
  value: MaterialCategoryColor
  label: string
  disabled?: boolean
  onChange: (color: MaterialCategoryColor) => void
}

export function CategoryColorPicker({
  value,
  label,
  disabled,
  onChange,
}: CategoryColorPickerProps) {
  const { t } = useTranslation()

  return (
    <RadioGroup
      value={value}
      disabled={disabled}
      aria-label={label}
      className="flex flex-wrap gap-2"
      onValueChange={(next) => onChange(next as MaterialCategoryColor)}
    >
      {CATEGORY_COLORS.map((color) => (
        <RadioGroupItem
          key={color}
          value={color}
          aria-label={t(`materials.categories.colors.${color}`)}
          style={{ backgroundColor: categoryColorVar(color) }}
          className="size-7 border-transparent data-checked:ring-2 data-checked:ring-ring data-checked:ring-offset-2 data-checked:ring-offset-background"
        />
      ))}
    </RadioGroup>
  )
}
