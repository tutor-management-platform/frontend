import type { ComponentProps, ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { pendingInvitation } from '@/shared/lib'
import { server } from '@/test/mocks/server'
import { ChooseRoleForm } from './choose-role-form'

const navigateMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => navigateMock,
    Link: ({ to, children, ...rest }: { to: string } & ComponentProps<'a'>) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }
})

const EXPIRED = 'Your Google sign-in has expired. Continue with Google again.'

function pendingSignup() {
  return http.get('/api/auth/google/signup', () =>
    HttpResponse.json({
      email: 'ada@gmail.com',
      fullName: 'Ada Lovelace',
      photoUrl: 'https://lh3.googleusercontent.com/ada',
    }),
  )
}

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return render(<ChooseRoleForm />, { wrapper })
}

function submitButton() {
  return screen.getByRole('button', { name: /create account/i })
}

beforeEach(() => {
  navigateMock.mockClear()
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('ChooseRoleForm', () => {
  it('shows the Google account being signed up', async () => {
    server.use(pendingSignup())
    renderForm()

    expect(await screen.findByText('ada@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
  })

  it('offers both roles and keeps submit disabled until one is picked', async () => {
    server.use(pendingSignup())
    renderForm()
    await screen.findByText('ada@gmail.com')

    expect(screen.getByRole('radio', { name: /^tutor/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^student/i })).toBeInTheDocument()
    expect(submitButton()).toBeDisabled()

    await userEvent.click(screen.getByRole('radio', { name: /^student/i }))
    expect(submitButton()).toBeEnabled()
  })

  it('creates the account with the chosen role and opens the app', async () => {
    let body: unknown
    server.use(
      pendingSignup(),
      http.post('/api/auth/google/signup', async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderForm()
    await screen.findByText('ada@gmail.com')

    await userEvent.click(screen.getByRole('radio', { name: /^student/i }))
    await userEvent.click(submitButton())

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/' }))
    expect(body).toEqual({ role: 'STUDENT' })
  })

  it('goes back to a remembered invitation after creating the account', async () => {
    server.use(
      pendingSignup(),
      http.post('/api/auth/google/signup', () => new HttpResponse(null, { status: 204 })),
    )
    pendingInvitation.remember('abc')
    renderForm()
    await screen.findByText('ada@gmail.com')

    await userEvent.click(screen.getByRole('radio', { name: /^student/i }))
    await userEvent.click(submitButton())

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: '/invitations/$token',
        params: { token: 'abc' },
      }),
    )
  })

  it('sends the visitor back to sign in when the Google sign-in expired', async () => {
    server.use(
      http.get('/api/auth/google/signup', () => new HttpResponse(null, { status: 401 })),
    )
    renderForm()

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true }),
    )
    expect(toast.error).toHaveBeenCalledWith(EXPIRED)
  })

  it('sends the visitor back to sign in when it expires before the role is sent', async () => {
    server.use(
      pendingSignup(),
      http.post('/api/auth/google/signup', () => new HttpResponse(null, { status: 401 })),
    )
    renderForm()
    await screen.findByText('ada@gmail.com')

    await userEvent.click(screen.getByRole('radio', { name: /^tutor/i }))
    await userEvent.click(submitButton())

    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true }),
    )
    expect(toast.error).toHaveBeenCalledWith(EXPIRED)
  })

  it('stays on the page so the visitor can retry other failures', async () => {
    server.use(
      pendingSignup(),
      http.post('/api/auth/google/signup', () =>
        HttpResponse.json({ message: 'Internal server error' }, { status: 500 }),
      ),
    )
    renderForm()
    await screen.findByText('ada@gmail.com')

    await userEvent.click(screen.getByRole('radio', { name: /^tutor/i }))
    await userEvent.click(submitButton())

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Internal server error'))
    expect(navigateMock).not.toHaveBeenCalled()
    expect(submitButton()).toBeEnabled()
  })
})
