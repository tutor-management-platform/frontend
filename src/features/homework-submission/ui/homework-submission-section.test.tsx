import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'

import { toHomework } from '@/entities/homework'
import type { HomeworkSubmissionResponse } from '@/shared/api'
import { server } from '@/test/mocks/server'
import {
  homeworkResponse,
  submissionFileResponse,
  submissionResponse,
} from '@/test/fixtures'
import { HomeworkSubmissionSection } from './homework-submission-section'

const UPLOAD_URL = 'https://storage.test/submissions/answer.pdf?signature=upload'
const homework = toHomework(homeworkResponse({ dueDate: '2099-01-01T00:00:00Z' }))

function renderSection(initial: HomeworkSubmissionResponse | null = null) {
  const state = { submission: initial, submitted: [] as unknown[] }

  server.use(
    http.get('*/api/homeworks/:id/submission', () => HttpResponse.json(state.submission)),
    http.post('*/api/homeworks/:id/submission/attachments/uploads', () =>
      HttpResponse.json(
        {
          key: 'homeworks/h/submissions/s/answer.pdf',
          url: UPLOAD_URL,
          requiredHeaders: { 'Content-Type': 'application/pdf' },
          expiresAt: '2099-01-01T00:15:00Z',
        },
        { status: 201 },
      ),
    ),
    http.post('*/api/homeworks/:id/submission/attachments', () => {
      const attachment = submissionFileResponse({ name: 'answer.pdf' })
      state.submission = submissionResponse({
        ...state.submission,
        attachments: [...(state.submission?.attachments ?? []), attachment],
      })
      return HttpResponse.json(attachment, { status: 201 })
    }),
    http.post('*/api/homeworks/:id/submission/submit', async ({ request }) => {
      const body = (await request.json()) as { answer?: string }
      state.submitted.push(body)
      state.submission = submissionResponse({
        ...state.submission,
        answer: body.answer ?? null,
        status: 'SUBMITTED_ON_TIME',
        submittedAt: '2026-10-09T18:00:00Z',
      })
      return HttpResponse.json(state.submission)
    }),
  )

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <HomeworkSubmissionSection homework={homework} />
    </QueryClientProvider>,
  )
  return state
}

const pdf = () => new File(['%PDF%'], 'answer.pdf', { type: 'application/pdf' })

describe('HomeworkSubmissionSection', () => {
  it('asks for an answer or an attachment before handing in', async () => {
    const user = userEvent.setup()
    renderSection()

    const handIn = await screen.findByRole('button', { name: 'Hand in' })
    expect(handIn).toBeDisabled()
    expect(screen.getByText('Write an answer or attach something first.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Answer'), 'x = 4')
    expect(handIn).toBeEnabled()
  })

  it('sends a file straight to storage and lists it on the submission', async () => {
    const user = userEvent.setup()
    let uploaded = false
    server.use(
      http.put(UPLOAD_URL, () => {
        uploaded = true
        return new HttpResponse(null, { status: 200 })
      }),
    )
    renderSection()

    await user.upload(await screen.findByLabelText('Attach files'), pdf())

    expect(await screen.findByRole('button', { name: 'Remove answer.pdf' })).toBeInTheDocument()
    expect(uploaded).toBe(true)
  })

  it('keeps the typed answer when an upload fails and lets it be retried', async () => {
    const user = userEvent.setup()
    let attempts = 0
    server.use(
      http.put(UPLOAD_URL, () => {
        attempts += 1
        return attempts === 1
          ? new HttpResponse(null, { status: 500 })
          : new HttpResponse(null, { status: 200 })
      }),
    )
    renderSection()

    await user.type(await screen.findByLabelText('Answer'), 'x = 4')
    await user.upload(screen.getByLabelText('Attach files'), pdf())

    expect(await screen.findByRole('alert')).toHaveTextContent('Upload failed')
    expect(screen.getByLabelText('Answer')).toHaveValue('x = 4')

    await user.click(screen.getByRole('button', { name: 'Retry uploading answer.pdf' }))

    expect(await screen.findByRole('button', { name: 'Remove answer.pdf' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Answer')).toHaveValue('x = 4')
  })

  it('hands in the answer and then shows what was handed in', async () => {
    const user = userEvent.setup()
    const state = renderSection()

    await user.type(await screen.findByLabelText('Answer'), 'x = 4')
    await user.click(screen.getByRole('button', { name: 'Hand in' }))

    expect(await screen.findByText(/^Handed in /)).toBeInTheDocument()
    expect(screen.getByText('x = 4')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hand in' })).not.toBeInTheDocument()
    expect(screen.getByText('Waiting for your tutor to review it.')).toBeInTheDocument()
    await waitFor(() => expect(state.submitted).toEqual([{ answer: 'x = 4' }]))
  })

  it('shows the grade and the feedback once the tutor has reviewed it', async () => {
    renderSection(
      submissionResponse({
        answer: 'x = 4',
        status: 'REVIEWED',
        submittedAt: '2026-10-09T18:00:00Z',
        grade: 8,
        feedback: 'Check exercise 3.',
        feedbackAt: '2026-10-10T09:00:00Z',
        attachments: [submissionFileResponse()],
      }),
    )

    const grade = await screen.findByText('Grade')
    expect(within(grade.parentElement as HTMLElement).getByText('8')).toBeInTheDocument()
    expect(screen.getByText('Check exercise 3.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download my-answers.pdf' })).toBeInTheDocument()
  })
})
