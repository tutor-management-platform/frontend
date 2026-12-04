import { createFileRoute } from '@tanstack/react-router'
import { ChooseRolePage } from '@/pages/choose-role'

export const Route = createFileRoute('/auth/choose-role')({
  component: ChooseRolePage,
})
