import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { toLessonDetails } from '@/entities/lesson'
import type { LessonResponse } from '@/shared/api'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { lessonResponse } from '@/test/fixtures'
import { LessonStatusActions } from './lesson-status-actions'
import { queryWrapper, testQueryClient } from '@/test/query-client'

const UPCOMING = '2999-09-01T17:00:00Z'
const PAST = '2000-09-01T17:00:00Z'

function renderActions(overrides: Partial<LessonResponse> = {}) {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
  render(
    <LessonStatusActions
      lesson={toLessonDetails(lessonResponse({ title: 'Past simple', ...overrides }))}
      timezone="Europe/Warsaw"
      locale="en"
    />,
    { wrapper },
  )
}

function captureStatusChange() {
  const bodies: unknown[] = []
  server.use(
    http.patch('*/api/v1/lessons/:lessonId/status', async ({ request }) => {
      const body = (await request.json()) as Partial<LessonResponse>
      bodies.push(body)
      return dataResponse(lessonResponse(body))
    }),
  )
  return bodies
}

describe('LessonStatusActions', () => {
  it('marks a scheduled lesson as completed', async () => {
    const bodies = captureStatusChange()
    renderActions({ scheduledStart: UPCOMING })

    await userEvent.click(screen.getByRole('button', { name: 'Mark as completed' }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'COMPLETED' }]))
  })

  it('cancels free of charge unless the tutor ticks the box', async () => {
    const bodies = captureStatusChange()
    renderActions({ scheduledStart: UPCOMING })

    await userEvent.click(screen.getByRole('button', { name: 'Cancel lesson' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('“Past simple”')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel lesson' }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'CANCELLED', chargeable: false }]))
  })

  it('cancels with a charge once the box is ticked', async () => {
    const bodies = captureStatusChange()
    renderActions({ scheduledStart: UPCOMING })

    await userEvent.click(screen.getByRole('button', { name: 'Cancel lesson' }))
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Students still pay' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel lesson' }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'CANCELLED', chargeable: true }]))
  })

  it('restores a cancelled lesson', async () => {
    const bodies = captureStatusChange()
    renderActions({ status: 'CANCELLED', chargeable: true })

    expect(screen.queryByRole('button', { name: 'Cancel lesson' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Restore lesson' }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'SCHEDULED' }]))
  })

  it('undoes a completion made ahead of time', async () => {
    const bodies = captureStatusChange()
    renderActions({ status: 'COMPLETED', chargeable: true, scheduledStart: UPCOMING })

    await userEvent.click(screen.getByRole('button', { name: 'Undo completion' }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'SCHEDULED' }]))
  })

  it('offers no undo for a lesson the clock completed', () => {
    renderActions({ status: 'COMPLETED', chargeable: true, scheduledStart: PAST })

    expect(screen.queryByRole('button', { name: 'Undo completion' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Mark as completed' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel lesson' })).toBeInTheDocument()
  })
})
