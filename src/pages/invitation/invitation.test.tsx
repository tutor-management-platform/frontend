import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { useSessionExpiry } from '@/features/auth'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { invitationPreviewResponse, studentResponse, userResponse } from '@/test/fixtures'
import { InvitationPage } from './index'
import { testQueryClient } from '@/test/query-client'

const signedOut = [
  http.get('*/api/v1/users/me', () => new HttpResponse(null, { status: 401 })),
  http.post('*/api/v1/auth/refresh', () => new HttpResponse(null, { status: 401 })),
]

function signedInAs(email: string, role: 'TUTOR' | 'STUDENT' = 'STUDENT') {
  return http.get('*/api/v1/users/me', () => dataResponse(userResponse({ email, role })))
}

function servePreview(overrides: Parameters<typeof invitationPreviewResponse>[0] = {}) {
  server.use(
    http.get('*/api/v1/invitations/:token', () => dataResponse(invitationPreviewResponse(overrides))),
  )
}

function renderPage(path = '/invitations/abc') {
  const rootRoute = createRootRoute({
    component: function Root() {
      useSessionExpiry()
      return <Outlet />
    },
  })
  const invitationRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/invitations/$token',
    validateSearch: (search: Record<string, unknown>): { decline?: boolean } =>
      search.decline ? { decline: true } : {},
    component: function Invitation() {
      const { token } = invitationRoute.useParams()
      const { decline } = invitationRoute.useSearch()
      return <InvitationPage token={token} decline={decline} />
    },
  })
  const stub = (path: string, text: string) =>
    createRoute({ getParentRoute: () => rootRoute, path, component: () => <div>{text}</div> })
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      invitationRoute,
      stub('/', 'overview stub'),
      stub('/login', 'login stub'),
      stub('/register', 'register stub'),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const queryClient = testQueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
  sessionStorage.clear()
})

describe('InvitationPage', () => {
  it('renders the invitation for a signed-out visitor', async () => {
    server.use(...signedOut)
    servePreview()
    const router = renderPage()

    expect(await screen.findByText('Iryna Melnyk invited you to Lumen')).toBeInTheDocument()
    expect(screen.getByText(/^The link expires on /)).toBeInTheDocument()
    expect(screen.queryByText(/^Sent to /)).not.toBeInTheDocument()
    const register = await screen.findByRole('link', { name: 'Create a student account' })
    const target = new URL(register.getAttribute('href') ?? '', 'http://localhost')
    expect(target.pathname).toBe('/register')
    expect(target.searchParams.get('email')).toBe('john@example.com')
    expect(target.searchParams.get('role')).toBe('STUDENT')
    const google = screen.getByRole('button', { name: /continue with google/i })
    expect(new URL(google.getAttribute('href') ?? '').searchParams.get('role')).toBe('STUDENT')
    expect(router.state.location.pathname).toBe('/invitations/abc')
  })

  it('remembers the invitation before the visitor logs in', async () => {
    server.use(...signedOut)
    servePreview()
    renderPage()

    await userEvent.click(await screen.findByRole('link', { name: 'Log in' }))

    expect(await screen.findByText('login stub')).toBeInTheDocument()
    expect(sessionStorage.getItem('lumen.pendingInvitation')).toBe('abc')
  })

  it('waits for the new session after the visitor signs in elsewhere', async () => {
    server.use(...signedOut)
    servePreview()
    const router = renderPage()
    await userEvent.click(await screen.findByRole('link', { name: 'Log in' }))
    await screen.findByText('login stub')
    sessionStorage.clear()
    server.use(signedInAs('john@example.com'))

    await router.navigate({ to: '/invitations/$token', params: { token: 'abc' } })

    expect(await screen.findByRole('button', { name: 'Accept invitation' })).toBeInTheDocument()
    expect(sessionStorage.getItem('lumen.pendingInvitation')).toBeNull()
  })

  it('accepts as the invited student and lands on the overview', async () => {
    const accepted: string[] = []
    server.use(
      signedInAs('john@example.com'),
      http.post('*/api/v1/invitations/:token/accept', ({ params }) => {
        accepted.push(String(params.token))
        return dataResponse(studentResponse(), { status: 201 })
      }),
    )
    servePreview()
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }))

    expect(await screen.findByText('overview stub')).toBeInTheDocument()
    expect(accepted).toEqual(['abc'])
    expect(toast.success).toHaveBeenCalledWith("You joined Iryna Melnyk's students")
  })

  it('explains a mismatched account', async () => {
    server.use(signedInAs('ann@example.com'))
    servePreview()
    renderPage()

    expect(
      await screen.findByText(
        'It was sent to john@example.com, and you are signed in as ann@example.com.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out and continue' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Accept invitation' })).not.toBeInTheDocument()
  })

  it('logs out a mismatched account and remembers the invitation', async () => {
    let loggedOut = false
    server.use(
      signedInAs('ann@example.com'),
      http.post('*/api/v1/auth/logout', () => {
        loggedOut = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    servePreview()
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Log out and continue' }))

    expect(await screen.findByText('login stub')).toBeInTheDocument()
    expect(loggedOut).toBe(true)
    expect(sessionStorage.getItem('lumen.pendingInvitation')).toBe('abc')
  })

  it('treats a tutor account as a mismatch', async () => {
    server.use(signedInAs('john@example.com', 'TUTOR'))
    servePreview()
    renderPage()

    expect(await screen.findByText('This invitation is for another account')).toBeInTheDocument()
  })

  it('shows the expired state', async () => {
    server.use(...signedOut)
    servePreview({ expired: true })
    renderPage()

    expect(await screen.findByText('This invitation has expired')).toBeInTheDocument()
    expect(screen.getByText('Ask Iryna Melnyk to send you a new one.')).toBeInTheDocument()
  })

  it('shows the closed state', async () => {
    server.use(...signedOut)
    servePreview({ status: 'REVOKED' })
    renderPage()

    expect(await screen.findByText('This invitation is no longer open')).toBeInTheDocument()
  })

  it('shows the invalid-link state on 404', async () => {
    server.use(
      ...signedOut,
      http.get('*/api/v1/invitations/:token', () =>
        HttpResponse.json({ message: 'StudentInvitation not found' }, { status: 404 }),
      ),
    )
    renderPage()

    expect(await screen.findByText('This invitation link is not valid')).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('declines from the email link without a session', async () => {
    const declined: string[] = []
    server.use(
      ...signedOut,
      http.post('*/api/v1/invitations/:token/decline', ({ params }) => {
        declined.push(String(params.token))
        return new HttpResponse(null, { status: 204 })
      }),
    )
    servePreview()
    renderPage('/invitations/abc?decline=1')

    expect(await screen.findByText('Decline this invitation?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Decline invitation' }))

    expect(await screen.findByText('Invitation declined')).toBeInTheDocument()
    expect(declined).toEqual(['abc'])
  })
})
