import { createFileRoute } from '@tanstack/react-router'

import { MaterialsPage } from '@/pages/materials'

export const Route = createFileRoute('/_authenticated/_workspace/materials')({
  component: MaterialsPage,
})
