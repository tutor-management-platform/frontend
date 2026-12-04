import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toLessonDetails } from '@/entities/lesson'
import type { LessonParticipantResponse, LessonResponse } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { UUID, lessonParticipantResponse, lessonResponse } from '@/test/fixtures'
import { LessonParticipants } from './lesson-participants'

const UPCOMING = '2999-09-01T17:00:00Z'

function renderParticipants(overrides: Partial<LessonResponse> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(
    <LessonParticipants
      lesson={toLessonDetails(lessonResponse({ workspaceId: UUID.workspace, ...overrides }))}
    />,
    { wrapper },
  )
}

function serveParticipants(...participants: LessonParticipantResponse[]) {
  server.use(
    http.get('*/api/lessons/:lessonId/attendance', () => HttpResponse.json(participants)),
  )
}

function captureMarks() {
  const marks: unknown[] = []
  server.use(
    http.put('*/api/lessons/:lessonId/attendance/:tutorStudentId', async ({ request, params }) => {
      const body = (await request.json()) as Partial<LessonParticipantResponse>
      marks.push({ tutorStudentId: params.tutorStudentId, ...body })
      return HttpResponse.json(lessonParticipantResponse(body))
    }),
  )
  return marks
}

describe('LessonParticipants', () => {
  it('asks for a workspace before tracking attendance', () => {
    renderParticipants({ workspaceId: null })

    expect(
      screen.getByText('Add the lesson to a workspace to track who attended.'),
    ).toBeInTheDocument()
  })

  it('says when the workspace has no students', async () => {
    serveParticipants()
    renderParticipants()

    expect(await screen.findByText('This workspace has no students yet.')).toBeInTheDocument()
  })

  it('lists every student as present by default', async () => {
    serveParticipants(lessonParticipantResponse())
    renderParticipants()

    expect(await screen.findByText('John Doe')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Present' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('checkbox', { name: 'Still pays' })).toBeNull()
  })

  it('marks a student absent ahead of the lesson as warned and free', async () => {
    serveParticipants(lessonParticipantResponse())
    const marks = captureMarks()
    renderParticipants({ scheduledStart: UPCOMING })

    await userEvent.click(await screen.findByRole('button', { name: 'Absent' }))

    await waitFor(() =>
      expect(marks).toEqual([
        { tutorStudentId: UUID.rosterEntry, status: 'ABSENT', notified: true, chargeable: false },
      ]),
    )
  })

  it('marks a student absent after the lesson as a no-show who pays', async () => {
    serveParticipants(lessonParticipantResponse())
    const marks = captureMarks()
    renderParticipants()

    await userEvent.click(await screen.findByRole('button', { name: 'Absent' }))

    await waitFor(() =>
      expect(marks).toEqual([
        { tutorStudentId: UUID.rosterEntry, status: 'ABSENT', notified: false, chargeable: true },
      ]),
    )
  })

  it('changes the payment of an absent student', async () => {
    serveParticipants(
      lessonParticipantResponse({ status: 'ABSENT', notified: true, chargeable: false }),
    )
    const marks = captureMarks()
    renderParticipants()

    await userEvent.click(await screen.findByRole('checkbox', { name: 'Still pays' }))

    await waitFor(() =>
      expect(marks).toEqual([
        { tutorStudentId: UUID.rosterEntry, status: 'ABSENT', notified: true, chargeable: true },
      ]),
    )
  })

  it('marks an absent student present again', async () => {
    serveParticipants(lessonParticipantResponse({ status: 'ABSENT', notified: true }))
    let reset = false
    server.use(
      http.delete('*/api/lessons/:lessonId/attendance/:tutorStudentId', () => {
        reset = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderParticipants()

    await userEvent.click(await screen.findByRole('button', { name: 'Present' }))

    await waitFor(() => expect(reset).toBe(true))
  })

  it('offers a retry when the students do not load', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId/attendance', () => new HttpResponse(null, { status: 500 })),
    )
    renderParticipants()

    expect(await screen.findByText('Could not load the students')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})
