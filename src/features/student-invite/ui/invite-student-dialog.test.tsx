import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { invitationResponse } from '@/test/fixtures'
import { InviteStudentDialog } from './invite-student-dialog'

async function openDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(<InviteStudentDialog />, { wrapper })
  await userEvent.click(screen.getByRole('button', { name: 'Invite student' }))
  return screen.findByRole('dialog')
}

async function invite(email: string) {
  await userEvent.type(screen.getByRole('textbox', { name: 'Student email' }), email)
  await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }))
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('InviteStudentDialog', () => {
  it('sends the email and closes with a toast', async () => {
    const sent: unknown[] = []
    server.use(
      http.post('*/api/students/invitations', async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(invitationResponse({ lastSentAt: null }), { status: 202 })
      }),
    )
    await openDialog()

    await invite(' john@example.com ')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent).toEqual([{ email: 'john@example.com' }])
    expect(toast.success).toHaveBeenCalledWith('Invitation sent to john@example.com')
  })

  it('explains an address that is not an email', async () => {
    await openDialog()

    await userEvent.type(screen.getByRole('textbox', { name: 'Student email' }), 'john@example')

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send invitation' })).toBeDisabled()
  })

  it('asks for the address when the form is sent empty', async () => {
    await openDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }))

    expect(await screen.findByText('Enter the student’s email')).toBeInTheDocument()
  })

  it('shows the conflict message when the student is already in the roster', async () => {
    server.use(
      http.post('*/api/students/invitations', () =>
        HttpResponse.json(
          { message: 'TutorStudent already exists: john@example.com' },
          { status: 409 },
        ),
      ),
    )
    await openDialog()

    await invite('john@example.com')

    expect(await screen.findByText('This student is already in your roster')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('asks to wait when the same email was invited a moment ago', async () => {
    server.use(
      http.post('*/api/students/invitations', () =>
        HttpResponse.json(
          { message: 'Invitation was sent less than a minute ago' },
          { status: 409 },
        ),
      ),
    )
    await openDialog()

    await invite('john@example.com')

    expect(await screen.findByText('You can resend it in a minute')).toBeInTheDocument()
  })
})
