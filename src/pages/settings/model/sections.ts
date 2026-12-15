import type { LucideIcon } from 'lucide-react'
import { PlugIcon, ShieldIcon, UserRoundIcon } from 'lucide-react'
import type { UserRole } from '@/entities/user'

export type SettingsGroupKey = 'account' | 'workspace'
export type SettingsSectionKey = 'profile' | 'security' | 'integrations'
export type SettingsRoute = '/settings/profile' | '/settings/security' | '/settings/integrations'

interface SettingsSection {
  key: SettingsSectionKey
  to: SettingsRoute
  icon: LucideIcon
  // Who sees the section; the route guard turns everyone else away.
  roles: readonly UserRole[]
}

interface SettingsGroup {
  key: SettingsGroupKey
  sections: readonly SettingsSection[]
}

const TUTOR = ['TUTOR'] as const
const EVERYONE = ['TUTOR', 'STUDENT'] as const

const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  {
    key: 'account',
    sections: [
      { key: 'profile', to: '/settings/profile', icon: UserRoundIcon, roles: EVERYONE },
      { key: 'security', to: '/settings/security', icon: ShieldIcon, roles: EVERYONE },
    ],
  },
  {
    key: 'workspace',
    sections: [{ key: 'integrations', to: '/settings/integrations', icon: PlugIcon, roles: TUTOR }],
  },
]

// A group with nothing left for the role is dropped with its label.
export function settingsGroupsFor(role: UserRole | undefined): readonly SettingsGroup[] {
  if (!role) return []
  return SETTINGS_GROUPS.map((group) => ({
    ...group,
    sections: group.sections.filter((section) => section.roles.includes(role)),
  })).filter((group) => group.sections.length > 0)
}
