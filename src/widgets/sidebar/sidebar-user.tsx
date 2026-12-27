import { Link, useMatchRoute } from '@tanstack/react-router'
import { ChevronsUpDownIcon, LogOutIcon, SettingsIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/entities/user'
import { useLogout } from '@/features/auth'
import { initialsOf } from '@/shared/lib'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Skeleton,
  useSidebar,
} from '@/shared/ui'

// Sidebar footer: the signed-in user (GET /api/v1/users/me) with a dropdown menu.
// Settings lives here rather than in the nav, so the button stays lit while
// any settings section is open.
export function SidebarUser() {
  const { t } = useTranslation()
  const session = useSession()
  const logout = useLogout()
  const { isMobile } = useSidebar()
  const matchRoute = useMatchRoute()

  if (session.isPending) {
    return (
      <div className="flex h-12 items-center gap-2 p-2">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5 group-data-[collapsible=icon]:hidden">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    )
  }

  const user = session.data
  if (!user) {
    return null
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                isActive={Boolean(matchRoute({ to: '/settings', fuzzy: true }))}
                aria-label={t('workspace.sidebar.userMenu.open')}
                className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
              >
                <Avatar>
                  {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                  <AvatarFallback>{initialsOf(user.fullName)}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate text-sm font-medium">{user.fullName}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {t(`user.role.${user.role}`)}
                  </span>
                </div>
                <ChevronsUpDownIcon className="text-muted-foreground group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent
            side={isMobile ? 'top' : 'right'}
            align="end"
            sideOffset={8}
            className="min-w-56"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="flex items-center gap-2 py-1">
                  <Avatar>
                    {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                    <AvatarFallback>{initialsOf(user.fullName)}</AvatarFallback>
                  </Avatar>
                  <div className="grid leading-tight">
                    <span className="truncate text-sm font-medium text-foreground">
                      {user.fullName}
                    </span>
                    <span className="truncate text-xs">{user.email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuItem render={<Link to="/settings/profile" />}>
                <SettingsIcon />
                {t('workspace.sidebar.userMenu.settings')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" onClick={() => logout.mutate()}>
                <LogOutIcon />
                {t('workspace.sidebar.userMenu.logout')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
