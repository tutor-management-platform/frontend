import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { LessonDetailsSheet } from './lesson-details-sheet'

function renderSheet() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(
    <LessonDetailsSheet
      lessonId={UUID.lesson}
      workspaceNames={new Map()}
      timezone="Europe/Warsaw"
      locale="en"
      onClose={vi.fn()}
      actions={(lesson) => <button type="button">Act on {lesson.title}</button>}
      statusActions={(lesson) => <button type="button">Change {lesson.status}</button>}
      sections={(lesson) => <p>Students of {lesson.title}</p>}
    />,
    { wrapper },
  )
}

describe('LessonDetailsSheet', () => {
  it('offers the actions for the loaded lesson', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        HttpResponse.json(lessonResponse({ title: 'Past simple' })),
      ),
    )
    renderSheet()

    expect(await screen.findByRole('button', { name: 'Act on Past simple' })).toBeInTheDocument()
  })

  it('shows a Google Meet link as its label and code, announced once', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        HttpResponse.json(lessonResponse({ meetingUrl: 'https://meet.google.com/abc-mnop-xyz' })),
      ),
    )
    renderSheet()

    const link = await screen.findByRole('link', { name: /Google Meet/ })
    expect(link).toHaveTextContent('Google Meetabc-mnop-xyz')
    expect(within(link).queryByRole('img')).toBeNull()
  })

  it('shows other meeting links by host and path', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        HttpResponse.json(lessonResponse({ meetingUrl: 'https://zoom.us/j/123' })),
      ),
    )
    renderSheet()

    const link = await screen.findByRole('link', { name: /zoom\.us/ })
    expect(link).toHaveTextContent('zoom.us/j/123')
    expect(screen.queryByRole('img', { name: 'Google Meet' })).not.toBeInTheDocument()
  })

  it('offers no actions for a lesson that is gone', async () => {
    server.use(http.get('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 404 })))
    renderSheet()

    expect(await screen.findByText('Lesson not found')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Act on/ })).not.toBeInTheDocument()
  })

  it('copies the meeting link', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        HttpResponse.json(lessonResponse({ meetingUrl: 'https://meet.google.com/abc-mnop-xyz' })),
      ),
    )
    renderSheet()

    await user.click(await screen.findByRole('button', { name: 'Copy link' }))

    await expect(navigator.clipboard.readText()).resolves.toBe(
      'https://meet.google.com/abc-mnop-xyz',
    )
  })

  it('shows the status with its actions and the composed sections', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        HttpResponse.json(lessonResponse({ title: 'Past simple' })),
      ),
    )
    renderSheet()

    expect(await screen.findByText('Scheduled')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change SCHEDULED' })).toBeInTheDocument()
    expect(screen.getByText('Students of Past simple')).toBeInTheDocument()
  })

  it.each([
    [true, 'Students still pay'],
    [false, 'No charge'],
  ])('says whether a cancelled lesson charges (%s)', async (chargeable, note) => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        HttpResponse.json(lessonResponse({ status: 'CANCELLED', chargeable })),
      ),
    )
    renderSheet()

    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.getByText(note)).toBeInTheDocument()
  })
})
