import type { ComponentProps } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { UpdateLessonRequest } from '@/shared/api'
import { toLessonDetails } from '@/entities/lesson'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  lessonResponse,
  meetingResponse,
  mixedWorkspaces,
  pageResponse,
  UUID,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { EditLessonDialog } from './edit-lesson-dialog'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    Link: ({ to, children, ...rest }: { to: string } & ComponentProps<'a'>) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }
})

const lesson = toLessonDetails(
  lessonResponse({
    title: 'Past simple',
    description: 'Bring the workbook',
    meetingUrl: 'https://meet.example.com/abc',
    price: '150.00',
    currency: 'PLN',
  }),
)

function renderDialog(target = lesson) {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
  render(<EditLessonDialog lesson={target} timezone="Europe/Warsaw" />, { wrapper })
}

function capturePatch(status = 200) {
  const sent: { body?: UpdateLessonRequest; calls: number } = { calls: 0 }
  server.use(
    http.patch('*/api/v1/lessons/:lessonId', async ({ request }) => {
      sent.calls += 1
      sent.body = (await request.json()) as UpdateLessonRequest
      return status === 200 ? dataResponse(lessonResponse()) : new HttpResponse(null, { status })
    }),
  )
  return sent
}

async function openDialog() {
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  return screen.findByRole('dialog')
}

beforeEach(() => {
  server.use(
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
  )
})

describe('EditLessonDialog', () => {
  it('opens pre-filled in the tutor timezone and sends only the changed fields', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    expect(screen.getByLabelText('Date')).toHaveValue('2026-09-01')
    expect(screen.getByLabelText('Start time')).toHaveValue('19:00')
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
    expect(screen.getByLabelText('Description')).toHaveValue('Bring the workbook')
    expect(screen.getByLabelText('Meeting link')).toHaveValue('https://meet.example.com/abc')
    expect(screen.getByLabelText('Price')).toHaveValue(150)
    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Past perfect')
    await userEvent.clear(screen.getByLabelText('Description'))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent.body).toEqual({ title: 'Past perfect', description: null })
  })

  it('keeps the archived workspace of the lesson and offers no other archived one', async () => {
    server.use(http.get('*/api/v1/workspaces', () => dataResponse(pageResponse(mixedWorkspaces()))))
    renderDialog(toLessonDetails(lessonResponse({ workspaceId: UUID.otherWorkspace })))
    await openDialog()

    const field = screen.getByRole('combobox', { name: 'Workspace' })
    await waitFor(() => expect(field).toHaveTextContent('Old physics'))
    await userEvent.click(field)

    const list = await screen.findByRole('listbox')
    expect(
      within(list)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['No workspace', 'Math tutoring', 'Old physics'])
  })

  it('closes without a request when nothing changed', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent.calls).toBe(0)
  })

  it('stays open when the save fails', async () => {
    const sent = capturePatch(500)
    renderDialog()
    await openDialog()

    await userEvent.type(screen.getByLabelText('Title'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.calls).toBe(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled())
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('closes for a lesson that is already gone', async () => {
    capturePatch(404)
    renderDialog()
    await openDialog()

    await userEvent.type(screen.getByLabelText('Title'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

const MEET = 'https://meet.google.com/abc-mnop-xyz'

const unlinked = toLessonDetails(lessonResponse({ title: 'Past simple', meetingUrl: null }))

async function chooseGoogleMeet(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
  await waitFor(() =>
    expect(screen.getByRole('menuitem', { name: /Google Meet/ })).not.toHaveTextContent('Connect'),
  )
  await user.click(screen.getByRole('menuitem', { name: /Google Meet/ }))
}

describe('EditLessonDialog — Generate a meeting', () => {
  it('offers no generation while the lesson already has a link', async () => {
    renderDialog()
    await openDialog()

    expect(screen.queryByRole('button', { name: 'Generate a meeting' })).not.toBeInTheDocument()
  })

  it('saves a generated link', async () => {
    const user = userEvent.setup()
    const sent = capturePatch()
    renderDialog(unlinked)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog')

    await chooseGoogleMeet(user)
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.body).toEqual({ meetingUrl: MEET }))
  })

  it('saves a typed link', async () => {
    const user = userEvent.setup()
    const sent = capturePatch()
    renderDialog(unlinked)
    await openDialog()

    await user.type(screen.getByLabelText('Meeting link'), 'https://zoom.us/j/1')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.body).toEqual({ meetingUrl: 'https://zoom.us/j/1' }))
  })

  it('blocks saving while the link is being created, then saves the link', async () => {
    const user = userEvent.setup()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const saved: UpdateLessonRequest[] = []
    server.use(
      http.post('*/api/v1/lessons/meetings', async () => {
        await gate
        return dataResponse(meetingResponse())
      }),
      http.patch('*/api/v1/lessons/:lessonId', async ({ request }) => {
        saved.push((await request.json()) as UpdateLessonRequest)
        return dataResponse(lessonResponse({ meetingUrl: MEET }))
      }),
    )
    renderDialog(unlinked)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog')

    await chooseGoogleMeet(user)

    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
    release()
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET))
    await waitFor(() => expect(saved).toEqual([expect.objectContaining({ meetingUrl: MEET })]))
  })
})

describe('EditLessonDialog — a lesson of a series', () => {
  const inSeries = { ...unlinked, seriesId: UUID.series }

  it('asks which lessons to change and closes once they are saved', async () => {
    const sent = capturePatch()
    renderDialog(inSeries)
    await openDialog()

    await userEvent.type(screen.getByLabelText('Title'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    const question = await screen.findByRole('alertdialog')
    expect(sent.calls).toBe(0)
    await userEvent.click(within(question).getByRole('radio', { name: /^This and following/ }))
    await userEvent.click(within(question).getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(sent).toMatchObject({ calls: 1, body: { title: 'Past simple!' } })
  })

  it('returns to the form with its values when the tutor cancels the question', async () => {
    const sent = capturePatch()
    renderDialog(inSeries)
    await openDialog()

    await userEvent.type(screen.getByLabelText('Title'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    const question = await screen.findByRole('alertdialog')
    await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple!')
    expect(sent.calls).toBe(0)
  })

  it('closes without a question when nothing changed', async () => {
    const sent = capturePatch()
    renderDialog(inSeries)
    await openDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(sent.calls).toBe(0)
  })

  it('saves a generated link only with the rest of the changes', async () => {
    const user = userEvent.setup()
    const sent = capturePatch()
    renderDialog(inSeries)
    await openDialog()

    await chooseGoogleMeet(user)
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled())
    expect(sent.calls).toBe(0)
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    const question = await screen.findByRole('alertdialog')
    await user.click(within(question).getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent).toEqual({ calls: 1, body: { meetingUrl: MEET } }))
  })
})
