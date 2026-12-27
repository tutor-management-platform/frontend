import type { ComponentProps } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { RegisterForm } from './register-form'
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

function renderForm(props: ComponentProps<typeof RegisterForm> = {}) {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
  return render(<RegisterForm {...props} />, { wrapper })
}

async function fillValidForm() {
  await userEvent.type(screen.getByLabelText('Full name'), 'Ann Tutor')
  await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
  await userEvent.type(screen.getByLabelText('Password'), 'password123')
  await userEvent.type(screen.getByLabelText('Confirm password'), 'password123')
  await userEvent.click(screen.getByRole('radio', { name: /^tutor/i }))
}

beforeEach(() => {
  navigateMock.mockClear()
  vi.spyOn(toast, 'error').mockImplementation(() => 'id')
})

describe('RegisterForm', () => {
  it('prefills the invited email and the student role', () => {
    renderForm({ email: 'john@example.com', role: 'STUDENT' })

    expect(screen.getByLabelText('Email')).toHaveValue('john@example.com')
    expect(screen.getByRole('radio', { name: /^student/i })).toBeChecked()
    const google = screen.getByRole('button', { name: /continue with google/i })
    expect(new URL(google.getAttribute('href') ?? '').searchParams.get('role')).toBe('STUDENT')
  })

  it('stops sending the invited role to Google once the visitor picks another one', async () => {
    renderForm({ email: 'john@example.com', role: 'STUDENT' })

    await userEvent.click(screen.getByRole('radio', { name: /^tutor/i }))

    const google = screen.getByRole('button', { name: /continue with google/i })
    expect(new URL(google.getAttribute('href') ?? '').searchParams.has('role')).toBe(false)
  })

  it('enables Create account once the form is valid, registers and goes to /login', async () => {
    let body: unknown
    server.use(
      http.post('*/api/v1/auth/register', async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 201 })
      }),
    )
    renderForm()
    const submit = screen.getByRole('button', { name: /create account/i })
    expect(submit).toBeDisabled()

    await fillValidForm()
    await waitFor(() => expect(submit).toBeEnabled())
    await userEvent.click(submit)

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/login' }))
    expect(body).toMatchObject({ fullName: 'Ann Tutor', email: 'ann@example.com', role: 'TUTOR' })
  })

  it('duplicate email (409) → error toast, stays on page', async () => {
    server.use(
      http.post('*/api/v1/auth/register', () =>
        HttpResponse.json({ status: 409, message: 'Email already registered' }, { status: 409 }),
      ),
    )
    renderForm()
    await fillValidForm()

    await userEvent.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Email already registered'))
    expect(navigateMock).not.toHaveBeenCalled()
  })
})
