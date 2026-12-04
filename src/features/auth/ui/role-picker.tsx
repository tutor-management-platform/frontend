import { useTranslation } from 'react-i18next'
import { BookOpen, GraduationCap } from 'lucide-react'
import { FieldLabel, RadioGroup, RadioGroupItem } from '@/shared/ui'

const ROLE_OPTIONS = [
  { value: 'TUTOR', icon: GraduationCap },
  { value: 'STUDENT', icon: BookOpen },
] as const

function RoleCard({ value, icon: Icon }: (typeof ROLE_OPTIONS)[number]) {
  const { t } = useTranslation()
  return (
    <FieldLabel
      htmlFor={`role-${value}`}
      className="flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:border-primary/40 has-[[data-slot=radio-group-item][data-checked]]:border-primary has-[[data-slot=radio-group-item][data-checked]]:bg-primary/5"
    >
      <RadioGroupItem id={`role-${value}`} value={value} className="mt-0.5" />
      <div className="grid gap-1">
        <span className="flex items-center gap-2 font-medium">
          <Icon className="size-4" />
          {t(`user.role.${value}`)}
        </span>
        <span className="text-sm text-muted-foreground">
          {t(`auth.roleDescription.${value}`)}
        </span>
      </div>
    </FieldLabel>
  )
}

export function RolePicker({
  value,
  onValueChange,
}: {
  value: string
  onValueChange: (value: string) => void
}) {
  return (
    <RadioGroup
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
    >
      {ROLE_OPTIONS.map((option) => (
        <RoleCard key={option.value} {...option} />
      ))}
    </RadioGroup>
  )
}
