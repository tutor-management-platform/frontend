import type { LucideIcon } from 'lucide-react'
import {
  CalendarDaysIcon,
  FolderKanbanIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  NotebookPenIcon,
  WalletIcon,
} from 'lucide-react'

export type NavKey =
  | 'overview'
  | 'workspaces'
  | 'students'
  | 'homeworks'
  | 'schedule'
  | 'finances'

export type NavRoute = '/' | '/workspaces' | '/students' | '/homeworks'

interface NavItem {
  key: NavKey
  icon: LucideIcon
  // No route yet = module not built; rendered as a disabled placeholder (#28).
  to?: NavRoute
  // Exact match only. Overview ('/') is a prefix of every route, so it must not
  // match fuzzily; section items match their whole subtree (e.g. /workspaces/$id).
  exact?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'overview', icon: LayoutDashboardIcon, to: '/', exact: true },
  { key: 'workspaces', icon: FolderKanbanIcon, to: '/workspaces' },
  { key: 'students', icon: GraduationCapIcon, to: '/students' },
  { key: 'homeworks', icon: NotebookPenIcon, to: '/homeworks' },
  { key: 'schedule', icon: CalendarDaysIcon },
  { key: 'finances', icon: WalletIcon },
]
