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

interface NavItem {
  key: NavKey
  icon: LucideIcon
}

// Placeholder sections (#25): clickable, but no routes behind them yet.
export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'overview', icon: LayoutDashboardIcon },
  { key: 'workspaces', icon: FolderKanbanIcon },
  { key: 'students', icon: GraduationCapIcon },
  { key: 'homeworks', icon: NotebookPenIcon },
  { key: 'schedule', icon: CalendarDaysIcon },
  { key: 'finances', icon: WalletIcon },
]
