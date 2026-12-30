import { useTranslation } from 'react-i18next'
import { useAllWorkspaces } from '@/entities/workspace'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui'

// Sentinel for "All workspaces" — the Select needs a concrete value, the API
// gets no `workspaceId` param at all.
const ALL = 'all'

interface ScheduleFiltersProps {
  workspaceId?: string
  onWorkspaceChange: (workspaceId?: string) => void
}

// Filter changes the request (query key), not the already fetched data —
// the value is owned by the URL via the calendar state hook.
export function ScheduleFilters({ workspaceId, onWorkspaceChange }: ScheduleFiltersProps) {
  const { t } = useTranslation()
  const { data: workspaces } = useAllWorkspaces()

  return (
    <Select
      value={workspaceId ?? ALL}
      onValueChange={(value) => {
        onWorkspaceChange(value === ALL ? undefined : String(value))
      }}
    >
      <SelectTrigger
        aria-label={t('schedule.filters.workspace')}
        size="sm"
        className="w-full min-w-40 sm:w-auto"
      >
        <SelectValue>
          {(value: unknown) =>
            value === ALL
              ? t('schedule.filters.allWorkspaces')
              : ((workspaces ?? []).find((workspace) => workspace.id === value)?.name ?? '')
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{t('schedule.filters.allWorkspaces')}</SelectItem>
        {(workspaces ?? []).map((workspace) => (
          <SelectItem key={workspace.id} value={workspace.id}>
            {workspace.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
