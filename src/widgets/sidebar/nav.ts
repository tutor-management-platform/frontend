import type { LucideIcon } from 'lucide-react'
import type { UserRole } from '@/entities/user'
import {
  CalendarDaysIcon,
  FolderKanbanIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  NotebookPenIcon,
  WalletIcon,
} from 'lucide-react'

export type NavKey =
  | 'overview'
  | 'workspaces'
  | 'students'
  | 'homeworks'
  | 'schedule'
  | 'materials'
  | 'finances'

export type NavRoute =
  | '/'
  | '/workspaces'
  | '/students'
  | '/homeworks'
  | '/schedule'
  | '/materials'
  | '/finances'

interface NavItem {
  key: NavKey
  icon: LucideIcon
  // No route yet = module not built; rendered as a disabled placeholder (#28).
  to?: NavRoute
  // Exact match only. Overview ('/') is a prefix of every route, so it must not
  // match fuzzily; section items match their whole subtree (e.g. /workspaces/$id).
  exact?: boolean
  // Who sees the item; every other screen is built for the tutor, whose data
  // the API keeps away from students.
  roles: readonly UserRole[]
}

const TUTOR = ['TUTOR'] as const
const EVERYONE = ['TUTOR', 'STUDENT'] as const

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'overview', icon: LayoutDashboardIcon, to: '/', exact: true, roles: TUTOR },
  { key: 'workspaces', icon: FolderKanbanIcon, to: '/workspaces', roles: TUTOR },
  { key: 'students', icon: GraduationCapIcon, to: '/students', roles: TUTOR },
  { key: 'homeworks', icon: NotebookPenIcon, to: '/homeworks', roles: EVERYONE },
  { key: 'schedule', icon: CalendarDaysIcon, to: '/schedule', roles: TUTOR },
  { key: 'materials', icon: LibraryIcon, to: '/materials', roles: TUTOR },
  { key: 'finances', icon: WalletIcon, to: '/finances', roles: TUTOR },
]

export function navItemsFor(role: UserRole | undefined): readonly NavItem[] {
  return role ? NAV_ITEMS.filter((item) => item.roles.includes(role)) : []
}
