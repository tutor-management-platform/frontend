import { createFileRoute } from '@tanstack/react-router'
import { SettingsLayout } from '@/pages/settings'

export const Route = createFileRoute('/_authenticated/_workspace/settings')({
  component: SettingsLayout,
})
