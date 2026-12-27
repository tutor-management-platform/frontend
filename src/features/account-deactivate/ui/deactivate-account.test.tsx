import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test/mocks/server'
import { DeactivateAccount } from './deactivate-account'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderDeactivate() {
  const queryClient = testQueryClient()
  const onDeactivated = vi.fn()
  const Wrapper = queryWrapper(queryClient)
  render(<DeactivateAccount onDeactivated={onDeactivated} />, { wrapper: Wrapper })
  return { onDeactivated }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('DeactivateAccount', () => {
  it('explains the 30-day retention before anything happens', () => {
    renderDeactivate()

    expect(screen.getByText(/keeps your data for 30 days/)).toBeInTheDocument()
  })

  it('deactivates only after confirmation, then hands over to sign out', async () => {
    const deleted = vi.fn()
    server.use(
      http.delete('*/api/v1/users/me', () => {
        deleted()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { onDeactivated } = renderDeactivate()
    const userEvents = userEvent.setup()

    await userEvents.click(screen.getByRole('button', { name: 'Deactivate account' }))
    expect(
      await screen.findByRole('alertdialog', { name: 'Deactivate your account?' }),
    ).toBeInTheDocument()
    expect(deleted).not.toHaveBeenCalled()

    await userEvents.click(screen.getByRole('button', { name: 'Deactivate' }))

    await waitFor(() => expect(onDeactivated).toHaveBeenCalled())
    expect(deleted).toHaveBeenCalledOnce()
    expect(toast.success).toHaveBeenCalledWith('Account deactivated')
  })

  it('keeps the account when the dialog is cancelled', async () => {
    const { onDeactivated } = renderDeactivate()
    const userEvents = userEvent.setup()

    await userEvents.click(screen.getByRole('button', { name: 'Deactivate account' }))
    await userEvents.click(await screen.findByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(onDeactivated).not.toHaveBeenCalled()
  })
})
