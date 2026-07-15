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

export type NavRoute = '/' | '/workspaces' | '/students'

interface NavItem {
  key: NavKey
  icon: LucideIcon
  // No route yet = module not built; rendered as a disabled placeholder (#28).
  to?: NavRoute
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'overview', icon: LayoutDashboardIcon, to: '/' },
  { key: 'workspaces', icon: FolderKanbanIcon, to: '/workspaces' },
  { key: 'students', icon: GraduationCapIcon, to: '/students' },
  { key: 'homeworks', icon: NotebookPenIcon },
  { key: 'schedule', icon: CalendarDaysIcon },
  { key: 'finances', icon: WalletIcon },
]
