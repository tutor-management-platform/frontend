import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { MaterialsPage } from '@/pages/materials'

const materialsSearchSchema = z.object({
  page: z.number().catch(0),
  categoryId: z.string().uuid().optional(),
})

export const Route = createFileRoute('/_authenticated/_workspace/materials')({
  validateSearch: materialsSearchSchema,
  component: MaterialsRoute,
})

function MaterialsRoute() {
  const { page, categoryId } = Route.useSearch()
  return <MaterialsPage page={page} categoryId={categoryId} />
}
