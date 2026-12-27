import type { ComponentProps } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { pendingInvitation } from '@/shared/lib'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { ChooseRoleForm } from './choose-role-form'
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

const EXPIRED = 'Your Google sign-in has expired. Continue with Google again.'

function pendingSignup() {
  return http.get('/api/v1/auth/google/signup', () =>
    dataResponse({
      email: 'ada@gmail.com',
      fullName: 'Ada Lovelace',
      photoUrl: 'https://lh3.googleusercontent.com/ada',
    }),
  )
}

function renderForm() {
  const queryClient = testQueryClient()
  const wrapper = queryWrapper(queryClient)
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
  it('shows the Google account, waits for a role, then creates the account and opens the app', async () => {
    let body: unknown
    server.use(
      pendingSignup(),
      http.post('/api/v1/auth/google/signup', async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderForm()

    expect(await screen.findByText('ada@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^tutor/i })).toBeInTheDocument()
    expect(submitButton()).toBeDisabled()
    await userEvent.click(screen.getByRole('radio', { name: /^student/i }))
    await userEvent.click(submitButton())

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/' }))
    expect(body).toEqual({ role: 'STUDENT' })
  })

  it('goes back to a remembered invitation after creating the account', async () => {
    server.use(
      pendingSignup(),
      http.post('/api/v1/auth/google/signup', () => new HttpResponse(null, { status: 204 })),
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
    server.use(http.get('/api/v1/auth/google/signup', () => new HttpResponse(null, { status: 401 })))
    renderForm()

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true }))
    expect(toast.error).toHaveBeenCalledWith(EXPIRED)
  })

  it('sends the visitor back to sign in when it expires before the role is sent', async () => {
    server.use(
      pendingSignup(),
      http.post('/api/v1/auth/google/signup', () => new HttpResponse(null, { status: 401 })),
    )
    renderForm()
    await screen.findByText('ada@gmail.com')

    await userEvent.click(screen.getByRole('radio', { name: /^tutor/i }))
    await userEvent.click(submitButton())

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: '/login', replace: true }))
    expect(toast.error).toHaveBeenCalledWith(EXPIRED)
  })

  it('stays on the page so the visitor can retry other failures', async () => {
    server.use(
      pendingSignup(),
      http.post('/api/v1/auth/google/signup', () =>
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
