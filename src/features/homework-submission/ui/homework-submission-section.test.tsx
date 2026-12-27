import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse, type RequestHandler } from 'msw'

import { toHomework } from '@/entities/homework'
import type { HomeworkSubmissionResponse } from '@/shared/api'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { UUID, homeworkResponse, submissionFileResponse, submissionResponse } from '@/test/fixtures'
import { HomeworkSubmissionSection } from './homework-submission-section'
import { testQueryClient } from '@/test/query-client'

const UPLOAD_URL = 'https://storage.test/submissions/answer.pdf?signature=upload'
const homework = toHomework(homeworkResponse({ dueDate: '2099-01-01T00:00:00Z' }))

function renderSection(
  initial: HomeworkSubmissionResponse | null = null,
  ...overrides: RequestHandler[]
) {
  const state = {
    submission: initial,
    submitted: [] as unknown[],
    reserved: 0,
    links: [] as unknown[],
    removed: [] as string[],
  }

  server.use(
    http.get('*/api/v1/homeworks/:id/submission', () => dataResponse(state.submission)),
    http.post('*/api/v1/homeworks/:id/submission/attachments/uploads', () => {
      state.reserved += 1
      return dataResponse(
        {
          key: 'homeworks/h/submissions/s/answer.pdf',
          url: UPLOAD_URL,
          requiredHeaders: { 'Content-Type': 'application/pdf' },
          expiresAt: '2099-01-01T00:15:00Z',
        },
        { status: 201 },
      )
    }),
    http.post('*/api/v1/homeworks/:id/submission/attachments', async ({ request }) => {
      const body = (await request.json()) as { kind: string; url?: string; name?: string }
      if (body.kind === 'LINK') state.links.push(body)
      const attachment =
        body.kind === 'LINK'
          ? submissionFileResponse({
              kind: 'LINK',
              name: body.name ?? null,
              url: body.url,
              mimeType: null,
              fileSizeBytes: null,
            })
          : submissionFileResponse({ name: 'answer.pdf' })
      state.submission = submissionResponse({
        ...state.submission,
        attachments: [...(state.submission?.attachments ?? []), attachment],
      })
      return dataResponse(attachment, { status: 201 })
    }),
    http.delete('*/api/v1/homeworks/:id/submission/attachments/:attachmentId', ({ params }) => {
      state.removed.push(String(params.attachmentId))
      state.submission = submissionResponse({ ...state.submission, attachments: [] })
      return new HttpResponse(null, { status: 204 })
    }),
    http.post('*/api/v1/homeworks/:id/submission/submit', async ({ request }) => {
      const body = (await request.json()) as { answer?: string }
      state.submitted.push(body)
      state.submission = submissionResponse({
        ...state.submission,
        answer: body.answer ?? null,
        status: 'SUBMITTED_ON_TIME',
        submittedAt: '2026-10-09T18:00:00Z',
      })
      return dataResponse(state.submission)
    }),
  )
  server.use(...overrides)

  const queryClient = testQueryClient()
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

  it('keeps the answer and the form when handing in fails', async () => {
    const user = userEvent.setup()
    renderSection(
      null,
      http.post(
        '*/api/v1/homeworks/:id/submission/submit',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )

    await user.type(await screen.findByLabelText('Answer'), 'x = 4')
    await user.click(screen.getByRole('button', { name: 'Hand in' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Hand in' })).toBeEnabled())
    expect(screen.getByLabelText('Answer')).toHaveValue('x = 4')
  })

  it('stops an answer longer than the API accepts and says why', async () => {
    const user = userEvent.setup()
    renderSection()

    await user.click(await screen.findByLabelText('Answer'))
    await user.paste('a'.repeat(10_001))

    expect(
      screen.getByText('Keep the answer under 10000 characters, or attach it as a file.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hand in' })).toBeDisabled()
  })

  it('turns away an empty file instead of offering a retry', async () => {
    const user = userEvent.setup()
    const state = renderSection()

    await user.upload(
      await screen.findByLabelText('Attach files'),
      new File([], 'empty.pdf', { type: 'application/pdf' }),
    )

    expect(screen.queryByText('empty.pdf')).not.toBeInTheDocument()
    expect(state.reserved).toBe(0)
  })

  it('adds a link and refuses an address that is not a web page', async () => {
    const user = userEvent.setup()
    const state = renderSection()

    await user.click(await screen.findByRole('button', { name: 'Add a link' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add a link' })
    const url = within(dialog).getByLabelText('Link')

    await user.type(url, 'javascript:alert(1)')
    await user.tab()
    expect(
      within(dialog).getByText('Use a full web address that starts with http:// or https://'),
    ).toBeInTheDocument()

    await user.clear(url)
    await user.type(url, 'https://docs.example.com/answer')
    await user.type(within(dialog).getByLabelText('Label'), 'My answer')
    await user.click(within(dialog).getByRole('button', { name: 'Add link' }))

    expect(await screen.findByRole('button', { name: 'Remove My answer' })).toBeInTheDocument()
    expect(state.links).toEqual([
      { kind: 'LINK', url: 'https://docs.example.com/answer', name: 'My answer' },
    ])
  })

  it('removes an attachment from the work in progress', async () => {
    const user = userEvent.setup()
    const state = renderSection(submissionResponse({ attachments: [submissionFileResponse()] }))

    await user.click(await screen.findByRole('button', { name: 'Remove my-answers.pdf' }))

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Remove my-answers.pdf' }),
      ).not.toBeInTheDocument(),
    )
    expect(state.removed).toEqual([UUID.submissionFile])
  })

  it('offers a retry when the work does not load', async () => {
    const user = userEvent.setup()
    let fails = true
    renderSection(
      null,
      http.get('*/api/v1/homeworks/:id/submission', () =>
        fails ? new HttpResponse(null, { status: 500 }) : dataResponse(null),
      ),
    )

    expect(await screen.findByText('Your work did not load')).toBeInTheDocument()
    fails = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('button', { name: 'Hand in' })).toBeInTheDocument()
  })
})
