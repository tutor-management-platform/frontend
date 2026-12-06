import type { ComponentProps, ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { userResponse } from '@/test/fixtures'
import { LoginForm } from './login-form'

const navigateMock = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => navigateMock,
    Link: ({
      to,
      search,
      children,
      ...rest
    }: { to: string; search?: Record<string, string> } & ComponentProps<'a'>) => (
      <a href={search ? `${to}?${new URLSearchParams(search).toString()}` : to} {...rest}>
        {children}
      </a>
    ),
  }
})

const user = userResponse({ fullName: 'Ann' })

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return render(<LoginForm />, { wrapper })
}

beforeEach(() => {
  navigateMock.mockClear()
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('LoginForm', () => {
  it('binds labels to inputs (accessible)', () => {
    renderForm()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  it('disables submit until the form is valid', async () => {
    renderForm()
    const submit = screen.getByRole('button', { name: /login/i })
    expect(submit).toBeDisabled()

    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')

    await waitFor(() => expect(submit).toBeEnabled())
  })

  it('links to password reset, carrying the typed email', async () => {
    renderForm()
    const link = screen.getByRole('link', { name: 'Forgot password?' })
    expect(link).toHaveAttribute('href', '/forgot-password?')

    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')

    expect(link).toHaveAttribute('href', '/forgot-password?email=ann%40example.com')
  })

  it('toggles password visibility', async () => {
    renderForm()
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')

    await userEvent.click(screen.getByRole('button', { name: /show password/i }))
    expect(password).toHaveAttribute('type', 'text')
  })

  it('valid submit → login mutation → navigates to /', async () => {
    let loggedIn = false
    server.use(
      http.get('*/api/users/me', () =>
        loggedIn ? HttpResponse.json(user) : new HttpResponse(null, { status: 401 }),
      ),
      http.post('*/api/auth/refresh', () => new HttpResponse(null, { status: 401 })),
      http.post('*/api/auth/login', () => {
        loggedIn = true
        return new HttpResponse(null, { status: 200 })
      }),
    )
    renderForm()

    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: /login/i }))

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/' }))
  })

  it('invalid credentials → error toast, stays on page', async () => {
    server.use(
      http.get('*/api/users/me', () => new HttpResponse(null, { status: 401 })),
      http.post('*/api/auth/refresh', () => new HttpResponse(null, { status: 401 })),
      http.post('*/api/auth/login', () =>
        HttpResponse.json({ status: 401, message: 'Invalid credentials' }, { status: 401 }),
      ),
    )
    renderForm()

    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrongpass')
    await userEvent.click(screen.getByRole('button', { name: /login/i }))

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Invalid credentials'))
    expect(navigateMock).not.toHaveBeenCalled()
  })
})
