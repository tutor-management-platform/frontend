import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { SchedulePage } from '@/pages/schedule'

// view/date/workspaceId/lesson live in the URL so views are shareable and F5-proof.
// Defaults are applied in useCalendarState, keeping bare /schedule URLs clean.
const scheduleSearchSchema = z.object({
  view: z.enum(['day', 'week', 'month']).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  workspaceId: z.uuid().optional(),
  lesson: z.uuid().optional(),
})

export const Route = createFileRoute('/_authenticated/_workspace/schedule')({
  validateSearch: scheduleSearchSchema,
  component: SchedulePage,
})
