import { createFileRoute } from '@tanstack/react-router'
import { ProfileSettingsPage } from '@/pages/settings'

export const Route = createFileRoute('/_authenticated/_workspace/settings/profile')({
  component: ProfileSettingsPage,
})
