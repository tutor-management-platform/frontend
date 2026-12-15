import { createFileRoute } from '@tanstack/react-router'
import { SecuritySettingsPage } from '@/pages/settings'

export const Route = createFileRoute('/_authenticated/_workspace/settings/security')({
  component: SecuritySettingsPage,
})
