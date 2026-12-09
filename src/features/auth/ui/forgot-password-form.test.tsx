import type { ComponentProps, ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { ForgotPasswordForm } from './forgot-password-form'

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

function renderForm(email?: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return render(<ForgotPasswordForm email={email} />, { wrapper })
}

beforeEach(() => {
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('ForgotPasswordForm', () => {
  it('prefills the email carried over from sign in, ready to send', async () => {
    renderForm('ann@example.com')

    expect(screen.getByLabelText('Email')).toHaveValue('ann@example.com')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Send reset link' })).toBeEnabled(),
    )
  })

  it('disables submit until the email is valid', async () => {
    renderForm()
    const submit = screen.getByRole('button', { name: 'Send reset link' })
    expect(submit).toBeDisabled()

    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')

    await waitFor(() => expect(submit).toBeEnabled())
  })

  it('sends the email and confirms the link is on its way', async () => {
    let body: unknown
    server.use(
      http.post('*/api/auth/password-reset/request', async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 202 })
      }),
    )
    renderForm()

    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(
      screen.getByText('We sent a password reset link to ann@example.com.'),
    ).toBeInTheDocument()
    expect(body).toEqual({ email: 'ann@example.com' })
  })

  it('goes back to the form to try a different email', async () => {
    server.use(
      http.post(
        '*/api/auth/password-reset/request',
        () => new HttpResponse(null, { status: 202 }),
      ),
    )
    renderForm()
    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))

    await userEvent.click(await screen.findByRole('button', { name: 'Use a different email' }))

    expect(screen.getByLabelText('Email')).toHaveValue('ann@example.com')
  })

  it('toasts a throttled request and keeps the form', async () => {
    server.use(
      http.post('*/api/auth/password-reset/request', () =>
        HttpResponse.json(
          { status: 429, message: 'Too many requests, retry in 60 seconds' },
          { status: 429 },
        ),
      ),
    )
    renderForm()

    await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Too many requests, retry in 60 seconds'),
    )
    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Check your email')).not.toBeInTheDocument()
  })
})
