import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { WorkspaceStatus } from '@/entities/workspace'
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui'

const FILTERS = ['ALL', 'ACTIVE', 'ARCHIVED'] as const
type Filter = (typeof FILTERS)[number]

// Status filter lives in the URL (?status=) so views are shareable and
// back/forward restores the selection.
export function WorkspaceStatusFilter({ status }: { status?: WorkspaceStatus }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const current: Filter = status ?? 'ALL'

  const apply = (next: Filter) => {
    void navigate({
      to: '/workspaces',
      search: { page: 0, status: next === 'ALL' ? undefined : next },
    })
  }

  return (
    <ToggleGroup
      aria-label={t('workspaces.filter.label')}
      value={[current]}
      onValueChange={(groupValue) => {
        const next = groupValue.at(0) as Filter | undefined
        // Base UI allows deselecting the active toggle — treat that as "All".
        apply(next ?? 'ALL')
      }}
    >
      {FILTERS.map((filter) => (
        <ToggleGroupItem key={filter} value={filter} variant="outline" size="sm">
          {t(`workspaces.filter.${filter}`)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
