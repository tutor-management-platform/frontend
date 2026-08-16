import { useTranslation } from 'react-i18next'
import { deviceTimezone } from '@/shared/lib'
import { useSession } from '../api/queries'

// Resolution order per SCHEDULE.md §2: profile zone → device zone → UTC.
// deviceTimezone() already falls back to 'UTC' internally.
export function useTimezone(): string {
  const { data: user } = useSession()
  return user?.timezone ?? deviceTimezone()
}

// Locale drives language, time format and first day of week — never time math.
export function useUserLocale(): string {
  const { data: user } = useSession()
  const { i18n } = useTranslation()
  return user?.locale ?? i18n.language
}
