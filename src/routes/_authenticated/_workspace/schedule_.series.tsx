import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { LessonSeriesPage } from '@/pages/lesson-series'

// ?series= is the series a lesson was opened from; the page points at it.
const lessonSeriesSearchSchema = z.object({ series: z.uuid().optional() })

export const Route = createFileRoute('/_authenticated/_workspace/schedule_/series')({
  validateSearch: lessonSeriesSearchSchema,
  component: LessonSeriesRoute,
})

function LessonSeriesRoute() {
  const { series } = Route.useSearch()
  return <LessonSeriesPage seriesId={series} />
}
