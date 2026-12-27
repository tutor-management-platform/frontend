import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { ChangePasswordRequest } from '@/shared/api'
import { validationFailed } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { ChangePasswordForm } from './change-password-form'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderForm() {
  const queryClient = testQueryClient()
  const Wrapper = queryWrapper(queryClient)
  render(<ChangePasswordForm />, { wrapper: Wrapper })
}

async function fill(current: string, next: string, confirm = next) {
  const userEvents = userEvent.setup()
  await userEvents.type(screen.getByLabelText('Current password'), current)
  await userEvents.type(screen.getByLabelText('New password'), next)
  await userEvents.type(screen.getByLabelText('Repeat new password'), confirm)
  return userEvents
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ChangePasswordForm', () => {
  it('changes the password and clears the form', async () => {
    const sent: ChangePasswordRequest[] = []
    server.use(
      http.post('*/api/v1/auth/change-password', async ({ request }) => {
        sent.push((await request.json()) as ChangePasswordRequest)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderForm()

    const userEvents = await fill('old-secret', 'new-secret-1')
    await userEvents.click(screen.getByRole('button', { name: 'Change password' }))

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Password changed'))
    expect(sent).toEqual([{ currentPassword: 'old-secret', newPassword: 'new-secret-1' }])
    expect(screen.getByLabelText('Current password')).toHaveValue('')
  })

  it('says so on the field when the current password is wrong', async () => {
    server.use(
      http.post('*/api/v1/auth/change-password', () =>
        HttpResponse.json(
          { status: 400, message: 'Current password is incorrect' },
          { status: 400 },
        ),
      ),
    )
    renderForm()

    const userEvents = await fill('wrong-one', 'new-secret-1')
    await userEvents.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByText('The current password is wrong')).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()

    await userEvents.type(screen.getByLabelText('Current password'), '!')

    expect(screen.queryByText('The current password is wrong')).not.toBeInTheDocument()
  })

  it('shows a problem with the new password on the new password', async () => {
    server.use(
      http.post('*/api/v1/auth/change-password', () =>
        validationFailed({ field: 'newPassword', message: 'The password is too common' }),
      ),
    )
    renderForm()

    const userEvents = await fill('old-secret', 'new-secret-1')
    await userEvents.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByText('The password is too common')).toBeInTheDocument()
    expect(screen.getByLabelText('New password')).toBeInvalid()
    expect(screen.getByLabelText('Current password')).toBeValid()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('asks for a new password of at least 8 characters', async () => {
    renderForm()

    const userEvents = await fill('old-secret', 'short')
    await userEvents.tab()

    expect(screen.getByText('At least 8 characters')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change password' })).toBeDisabled()
  })

  it('asks for the same new password twice', async () => {
    renderForm()

    const userEvents = await fill('old-secret', 'new-secret-1', 'new-secret-2')
    await userEvents.tab()

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
  })
})
