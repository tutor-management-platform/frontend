import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { invitationResponse, pageResponse } from '@/test/fixtures'
import { PendingInvitations } from './pending-invitations'

const SENT = '1d1d1d1d-1d1d-41d1-81d1-000000000001'
const FAILED = '1d1d1d1d-1d1d-41d1-81d1-000000000002'
const EXPIRED = '1d1d1d1d-1d1d-41d1-81d1-000000000003'

function serveInvitations() {
  let invitations = [
    invitationResponse({ id: SENT, email: 'sent@example.com' }),
    invitationResponse({
      id: FAILED,
      email: 'failed@example.com',
      lastSentAt: null,
      sendFailedAt: '2026-12-04T10:00:05Z',
    }),
    invitationResponse({ id: EXPIRED, email: 'expired@example.com', expired: true }),
  ]
  server.use(
    http.get('*/api/students/invitations', () => HttpResponse.json(pageResponse(invitations))),
    http.delete('*/api/students/invitations/:id', ({ params }) => {
      invitations = invitations.filter((invitation) => invitation.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return {
    replace: (id: string, next: ReturnType<typeof invitationResponse>) => {
      invitations = invitations.map((invitation) => (invitation.id === id ? next : invitation))
    },
  }
}

function renderWidget() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(<PendingInvitations />, { wrapper })
}

async function rowOf(email: string) {
  const list = await screen.findByRole('list', { name: 'Pending invitations' })
  return within(list).getByText(email).closest('li') as HTMLElement
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('PendingInvitations', () => {
  it('lists pending invitations with their delivery state', async () => {
    serveInvitations()
    renderWidget()

    expect(within(await rowOf('sent@example.com')).getByText('Sent')).toBeInTheDocument()
    expect(within(await rowOf('failed@example.com')).getByText('Not delivered')).toBeInTheDocument()
    expect(within(await rowOf('expired@example.com')).getByText('Expired')).toBeInTheDocument()
  })

  it('keeps asking until a fresh invitation is sent', async () => {
    let calls = 0
    server.use(
      http.get('*/api/students/invitations', () => {
        calls += 1
        const sent = calls > 1 ? {} : { lastSentAt: null }
        return HttpResponse.json(pageResponse([invitationResponse({ id: SENT, ...sent })]))
      }),
    )
    renderWidget()

    expect(await screen.findByText('Sending…')).toBeInTheDocument()
    expect(await screen.findByText('Sent', {}, { timeout: 4000 })).toBeInTheDocument()
  })

  it('lists every pending invitation, page after page', async () => {
    const all = Array.from({ length: 25 }, (_, index) =>
      invitationResponse({
        id: `1d1d1d1d-1d1d-41d1-81d1-${String(index).padStart(12, '0')}`,
        email: `student${index}@example.com`,
      }),
    )
    server.use(
      http.get('*/api/students/invitations', ({ request }) => {
        const query = new URL(request.url).searchParams
        const page = Number(query.get('page'))
        const size = Number(query.get('size'))
        return HttpResponse.json({
          content: all.slice(page * size, (page + 1) * size),
          page,
          size,
          totalElements: all.length,
          totalPages: Math.ceil(all.length / size),
        })
      }),
    )
    renderWidget()

    const list = await screen.findByRole('list', { name: 'Pending invitations' })
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(25))
  })

  it('renders nothing when no invitation is pending', async () => {
    let asked = false
    server.use(
      http.get('*/api/students/invitations', () => {
        asked = true
        return HttpResponse.json(pageResponse([]))
      }),
    )
    renderWidget()

    await waitFor(() => expect(asked).toBe(true))
    expect(screen.queryByRole('list', { name: 'Pending invitations' })).not.toBeInTheDocument()
  })

  it('leaves an invitation on its way to the platform', async () => {
    server.use(
      http.get('*/api/students/invitations', () =>
        HttpResponse.json(
          pageResponse([
            invitationResponse({ id: SENT, email: 'sent@example.com' }),
            invitationResponse({ id: FAILED, email: 'sending@example.com', lastSentAt: null }),
          ]),
        ),
      ),
    )
    renderWidget()

    for (const email of ['sent@example.com', 'sending@example.com']) {
      const row = await rowOf(email)
      expect(within(row).queryByRole('button', { name: 'Invite again' })).not.toBeInTheDocument()
      expect(within(row).queryByRole('button', { name: 'Resend' })).not.toBeInTheDocument()
    }
  })

  it.each([
    ['failed', FAILED, 'failed@example.com'],
    ['expired', EXPIRED, 'expired@example.com'],
  ])('invites again once the %s invitation is the tutor’s turn', async (_, id, email) => {
    const invitations = serveInvitations()
    const sent: unknown[] = []
    server.use(
      http.post('*/api/students/invitations', async ({ request }) => {
        sent.push(await request.json())
        const next = invitationResponse({ id, email, lastSentAt: null })
        invitations.replace(id, next)
        return HttpResponse.json(next, { status: 202 })
      }),
    )
    renderWidget()

    await userEvent.click(within(await rowOf(email)).getByRole('button', { name: 'Invite again' }))

    await waitFor(async () =>
      expect(within(await rowOf(email)).getByText('Sending…')).toBeInTheDocument(),
    )
    expect(sent).toEqual([{ email }])
    expect(toast.success).toHaveBeenCalledWith(`Invitation sent to ${email}`)
  })

  it('revoke asks first and removes the row', async () => {
    serveInvitations()
    renderWidget()

    const row = await rowOf('sent@example.com')
    await userEvent.click(within(row).getByRole('button', { name: 'Revoke' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('The link sent to sent@example.com will stop working.')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoke invitation' }))

    await waitFor(() => expect(screen.queryByText('sent@example.com')).not.toBeInTheDocument())
    expect(toast.success).toHaveBeenCalledWith('Invitation revoked')
  })
})
