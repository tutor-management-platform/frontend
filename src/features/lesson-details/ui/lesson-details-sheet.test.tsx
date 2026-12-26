import { render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { LessonDetailsSheet } from './lesson-details-sheet'
import { queryWrapper, testQueryClient } from '@/test/query-client'

function renderSheet() {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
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
        dataResponse(lessonResponse({ title: 'Past simple' })),
      ),
    )
    renderSheet()

    expect(await screen.findByRole('button', { name: 'Act on Past simple' })).toBeInTheDocument()
  })

  it('shows a Google Meet link as its label and code, announced once', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        dataResponse(lessonResponse({ meetingUrl: 'https://meet.google.com/abc-mnop-xyz' })),
      ),
    )
    renderSheet()

    const link = await screen.findByRole('link', { name: /Google Meet/ })
    expect(link).toHaveTextContent('Google Meetabc-mnop-xyz')
    expect(within(link).queryByRole('img')).toBeNull()
  })

  it('offers no actions for a lesson that is gone', async () => {
    server.use(http.get('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 404 })))
    renderSheet()

    expect(await screen.findByText('Lesson not found')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Act on/ })).not.toBeInTheDocument()
  })

  it('shows the status with its actions and the composed sections', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        dataResponse(lessonResponse({ title: 'Past simple' })),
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
        dataResponse(lessonResponse({ status: 'CANCELLED', chargeable })),
      ),
    )
    renderSheet()

    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.getByText(note)).toBeInTheDocument()
  })
})
