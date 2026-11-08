import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useLesson } from '@/entities/lesson'
import type { LessonResponse } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { UUID, lessonResponse } from '@/test/fixtures'
import { LessonStatusMenu } from './lesson-status-menu'

const UPCOMING = '2999-09-01T17:00:00Z'

// The menu gets its lesson from the query, as in the calendar, so a change
// shows up once the API answers and the lesson is fetched again.
function Host() {
  const lesson = useLesson(UUID.lesson)
  return lesson.data ? <LessonStatusMenu lesson={lesson.data} /> : null
}

function renderMenu(overrides: Partial<LessonResponse> = {}) {
  let stored = lessonResponse(overrides)
  const bodies: unknown[] = []
  server.use(
    http.get('*/api/lessons/:lessonId', () => HttpResponse.json(stored)),
    http.patch('*/api/lessons/:lessonId/status', async ({ request }) => {
      const body = (await request.json()) as Partial<LessonResponse>
      bodies.push(body)
      stored = { ...stored, chargeable: false, ...body }
      return HttpResponse.json(stored)
    }),
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(<Host />, { wrapper })
  return bodies
}

async function openMenu(status: string) {
  await userEvent.click(await screen.findByRole('button', { name: `Status: ${status}` }))
}

describe('LessonStatusMenu', () => {
  it('names the current status', async () => {
    renderMenu({ scheduledStart: UPCOMING })

    expect(await screen.findByRole('button', { name: 'Status: Scheduled' })).toHaveTextContent(
      'Scheduled',
    )
  })

  it('pairs every status with who pays', async () => {
    renderMenu({ scheduledStart: UPCOMING })

    await openMenu('Scheduled')

    expect((await screen.findAllByRole('menuitemradio')).map((item) => item.textContent)).toEqual([
      'ScheduledCharged once it takes place',
      'CompletedStudents pay for it',
    ])
    expect(screen.getByRole('menuitem', { name: /^Cancelled/ })).toHaveTextContent(
      'Choose who pays',
    )
  })

  it('completes the lesson from the menu', async () => {
    const bodies = renderMenu({ scheduledStart: UPCOMING })

    await openMenu('Scheduled')
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /^Completed/ }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'COMPLETED' }]))
  })

  it('asks who pays before it cancels', async () => {
    const bodies = renderMenu({ scheduledStart: UPCOMING })

    await openMenu('Scheduled')
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Cancelled/ }))

    expect(await screen.findByRole('menuitem', { name: 'Cancel the lesson' })).toBeInTheDocument()
    expect(screen.getAllByRole('menuitemradio').map((item) => item.textContent)).toEqual([
      'Nobody paysThe lesson is free',
      'Students still payCharged as usual',
    ])
    expect(bodies).toEqual([])
  })

  it.each([
    [/^Nobody pays/, false],
    [/^Students still pay/, true],
  ])('cancels with the charge picked (%s)', async (name, chargeable) => {
    const bodies = renderMenu({ scheduledStart: UPCOMING })

    await openMenu('Scheduled')
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Cancelled/ }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'CANCELLED', chargeable }]))
  })

  it('goes back to the statuses without cancelling', async () => {
    const bodies = renderMenu({ scheduledStart: UPCOMING })

    await openMenu('Scheduled')
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Cancelled/ }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Cancel the lesson' }))

    expect(await screen.findByRole('menuitemradio', { name: /^Completed/ })).toBeInTheDocument()
    expect(bodies).toEqual([])
  })

  it('shows the charge of a cancelled lesson and changes it', async () => {
    const bodies = renderMenu({ status: 'CANCELLED', chargeable: false })

    await openMenu('Cancelled')
    expect(await screen.findByRole('menuitem', { name: /^Cancelled/ })).toHaveTextContent(
      'Nobody pays',
    )
    await userEvent.click(screen.getByRole('menuitem', { name: /^Cancelled/ }))
    expect(await screen.findByRole('menuitemradio', { name: /^Nobody pays/ })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await userEvent.click(screen.getByRole('menuitemradio', { name: /^Students still pay/ }))

    await waitFor(() => expect(bodies).toEqual([{ status: 'CANCELLED', chargeable: true }]))
  })

  it('offers no way back to scheduled once the lesson is over', async () => {
    renderMenu({ status: 'COMPLETED', chargeable: true })

    await openMenu('Completed')

    expect(await screen.findByRole('menuitemradio', { name: /^Completed/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitemradio', { name: /^Scheduled/ })).toBeNull()
  })

  it('sends nothing when the current status is picked again', async () => {
    const bodies = renderMenu({ scheduledStart: UPCOMING })

    await openMenu('Scheduled')
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /^Scheduled/ }))

    expect(bodies).toEqual([])
  })
})
