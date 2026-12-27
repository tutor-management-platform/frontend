import type { ComponentProps } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { i18n } from '@/app/i18n'
import { validationFailed } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { ResetPasswordForm } from './reset-password-form'
import { queryWrapper, testQueryClient } from '@/test/query-client'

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

function renderForm() {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
  return render(<ResetPasswordForm token="reset-token" />, { wrapper })
}

async function fillIn(password: string, confirmation = password) {
  await userEvent.type(screen.getByLabelText('New password'), password)
  await userEvent.type(screen.getByLabelText('Confirm new password'), confirmation)
}

beforeEach(() => {
  navigateMock.mockClear()
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
})

afterEach(async () => {
  await i18n.changeLanguage('en')
})

describe('ResetPasswordForm', () => {
  it('disables submit until both passwords match', async () => {
    renderForm()
    const submit = screen.getByRole('button', { name: 'Set new password' })
    expect(submit).toBeDisabled()

    await fillIn('n3w-password', 'n3w-passw0rd')
    expect(submit).toBeDisabled()

    await userEvent.clear(screen.getByLabelText('Confirm new password'))
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'n3w-password')
    await waitFor(() => expect(submit).toBeEnabled())
  })

  it('tells the visitor the passwords do not match', async () => {
    renderForm()

    await fillIn('n3w-password', 'n3w-passw0rd')
    await userEvent.tab()

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
  })

  it('words the mismatch in the interface language', async () => {
    await i18n.changeLanguage('uk')
    renderForm()

    await userEvent.type(screen.getByLabelText('Новий пароль'), 'n3w-password')
    await userEvent.type(screen.getByLabelText('Повторіть новий пароль'), 'n3w-passw0rd')
    await userEvent.tab()

    expect(await screen.findByText('Паролі не збігаються')).toBeInTheDocument()
  })

  it('reveals both fields together', async () => {
    renderForm()

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))

    expect(screen.getByLabelText('New password')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Confirm new password')).toHaveAttribute('type', 'text')
  })

  it('sends the token with the new password and goes to sign in', async () => {
    let body: unknown
    server.use(
      http.post('*/api/v1/auth/password-reset/confirm', async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderForm()

    await fillIn('n3w-password')
    await userEvent.click(screen.getByRole('button', { name: 'Set new password' }))

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true }))
    expect(toast.success).toHaveBeenCalledWith('Password changed. Sign in with your new password.')
    expect(body).toEqual({ token: 'reset-token', newPassword: 'n3w-password' })
  })

  it('explains a rejected link and offers a new one', async () => {
    server.use(
      http.post('*/api/v1/auth/password-reset/confirm', () =>
        HttpResponse.json(
          { status: 400, message: 'The reset link is invalid or has expired' },
          { status: 400 },
        ),
      ),
    )
    renderForm()

    await fillIn('n3w-password')
    await userEvent.click(screen.getByRole('button', { name: 'Set new password' }))

    expect(await screen.findByText('This link no longer works')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
    expect(toast.error).not.toHaveBeenCalled()
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it('shows a problem with the new password on the field and keeps the link', async () => {
    server.use(
      http.post('*/api/v1/auth/password-reset/confirm', () =>
        validationFailed({ field: 'newPassword', message: 'The password is too common' }),
      ),
    )
    renderForm()

    await fillIn('n3w-password')
    await userEvent.click(screen.getByRole('button', { name: 'Set new password' }))

    expect(await screen.findByText('The password is too common')).toBeInTheDocument()
    expect(screen.getByLabelText('New password')).toBeInvalid()
    expect(screen.queryByText('This link no longer works')).not.toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('toasts any other failure and keeps the form', async () => {
    server.use(
      http.post('*/api/v1/auth/password-reset/confirm', () =>
        HttpResponse.json({ status: 500, message: 'Something broke' }, { status: 500 }),
      ),
    )
    renderForm()

    await fillIn('n3w-password')
    await userEvent.click(screen.getByRole('button', { name: 'Set new password' }))

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Something broke'))
    expect(screen.getByLabelText('New password')).toBeInTheDocument()
  })
})
