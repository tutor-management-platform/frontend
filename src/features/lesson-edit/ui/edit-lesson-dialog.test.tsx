import type { ComponentProps, ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { UpdateLessonRequest } from '@/shared/api'
import { toLessonDetails } from '@/entities/lesson'
import { server } from '@/test/mocks/server'
import {
  integrationResponse,
  lessonResponse,
  meetingResponse,
  pageResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { EditLessonDialog } from './edit-lesson-dialog'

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
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(<EditLessonDialog lesson={target} timezone="Europe/Warsaw" />, { wrapper })
}

function capturePatch(status = 200) {
  const sent: { body?: UpdateLessonRequest; calls: number } = { calls: 0 }
  server.use(
    http.patch('*/api/lessons/:lessonId', async ({ request }) => {
      sent.calls += 1
      sent.body = (await request.json()) as UpdateLessonRequest
      return status === 200
        ? HttpResponse.json(lessonResponse())
        : new HttpResponse(null, { status })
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
    http.get('*/api/workspaces', () => HttpResponse.json(pageResponse([workspaceSummaryResponse()]))),
  )
})

describe('EditLessonDialog', () => {
  it('opens pre-filled with the lesson in the tutor timezone', async () => {
    renderDialog()

    await openDialog()

    expect(screen.getByLabelText('Date')).toHaveValue('2026-09-01')
    expect(screen.getByLabelText('Start time')).toHaveValue('19:00')
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
    expect(screen.getByLabelText('Description')).toHaveValue('Bring the workbook')
    expect(screen.getByLabelText('Meeting link')).toHaveValue('https://meet.example.com/abc')
    expect(screen.getByLabelText('Price')).toHaveValue(150)
  })

  it('sends only the fields the tutor changed and closes', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Past perfect')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent.body).toEqual({ title: 'Past perfect' })
  })

  it('clears an emptied field with null', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    await userEvent.clear(screen.getByLabelText('Description'))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.body).toEqual({ description: null }))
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

  it('copies the meeting link', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.click(await screen.findByRole('button', { name: 'Copy link' }))

    await expect(navigator.clipboard.readText()).resolves.toBe('https://meet.example.com/abc')
  })

  it('clears the link with null when the tutor removes it', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Remove link' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.body).toEqual({ meetingUrl: null }))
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

  it('saves a generated link together with its Meet space', async () => {
    const user = userEvent.setup()
    const sent = capturePatch()
    renderDialog(unlinked)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog')

    await chooseGoogleMeet(user)
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() =>
      expect(sent.body).toEqual({
        meetingUrl: MEET,
        meetingPlatform: 'GOOGLE_MEET',
        meetingId: 'spaces/jQCFfuBOdN5z',
      }),
    )
  })

  it('drops the Meet space once the tutor replaces the generated link', async () => {
    const user = userEvent.setup()
    const sent = capturePatch()
    renderDialog(unlinked)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog')

    await chooseGoogleMeet(user)
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET))
    await user.click(screen.getByRole('button', { name: 'Remove link' }))
    await user.type(screen.getByLabelText('Meeting link'), 'https://zoom.us/j/1')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.body).toEqual({ meetingUrl: 'https://zoom.us/j/1' }))
  })

  it('blocks saving while the link is being created', async () => {
    const user = userEvent.setup()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.post('*/api/lessons/meetings', async () => {
        await gate
        return HttpResponse.json(meetingResponse())
      }),
    )
    renderDialog(unlinked)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog')

    await chooseGoogleMeet(user)

    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
    release()
    await waitFor(() => expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET))
  })

  it('points to the settings when Google Meet is off', async () => {
    const user = userEvent.setup()
    let generated = 0
    server.use(
      http.get('*/api/integrations', () =>
        HttpResponse.json([
          integrationResponse({ permissions: [{ permission: 'MEET', enabled: false }] }),
        ]),
      ),
      http.post('*/api/lessons/meetings', () => {
        generated += 1
        return HttpResponse.json(meetingResponse())
      }),
    )
    renderDialog(unlinked)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await screen.findByRole('dialog')

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    const item = await screen.findByRole('menuitem', { name: /Google Meet/ })

    await waitFor(() => expect(item).toHaveTextContent('Connect'))
    expect(item).toHaveAttribute('href', '/settings/integrations')
    expect(generated).toBe(0)
  })
})
