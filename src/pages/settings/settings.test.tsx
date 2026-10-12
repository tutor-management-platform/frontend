import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { ConsentResult } from '@/features/integration-access'
import { userResponse } from '@/test/fixtures'
import { server } from '@/test/mocks/server'
import { SettingsPage } from '.'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderSettings(consentResult: ConsentResult = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const onReported = vi.fn()
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
  render(<SettingsPage consentResult={consentResult} onConsentResultReported={onReported} />, {
    wrapper: Wrapper,
  })
  return { onReported }
}

function signInAs(role: 'TUTOR' | 'STUDENT') {
  server.use(http.get('*/api/users/me', () => HttpResponse.json(userResponse({ role }))))
}

beforeEach(() => {
  vi.clearAllMocks()
  signInAs('TUTOR')
})

describe('SettingsPage', () => {
  it('shows the Google integration on the Integrations tab', async () => {
    renderSettings()

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(await screen.findByRole('tab', { name: 'Integrations' })).toBeInTheDocument()
    expect(await screen.findByText('Google')).toBeInTheDocument()
  })

  it('offers no integrations to a student', async () => {
    signInAs('STUDENT')
    renderSettings()

    expect(await screen.findByText('Nothing to set up yet')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Integrations' })).not.toBeInTheDocument()
  })

  describe('after a consent', () => {
    it('reports a successful connection and drops the query string', async () => {
      const { onReported } = renderSettings({ connected: 'GOOGLE' })

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith('Google access updated', expect.anything()),
      )
      expect(onReported).toHaveBeenCalled()
    })

    it.each([
      ['cancelled', 'Nothing changed: the consent was cancelled.'],
      ['oauth_failed', 'The account could not be connected. Try again.'],
      [
        'account_conflict',
        'This account is already linked to another Lumen user, or you linked a different account before.',
      ],
    ] as const)('explains the %s error and drops the query string', async (error, message) => {
      const { onReported } = renderSettings({ error })

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message, expect.anything()))
      expect(toast.success).not.toHaveBeenCalled()
      expect(onReported).toHaveBeenCalled()
    })

    it('reports nothing without a result', async () => {
      const { onReported } = renderSettings()

      await screen.findByText('Google')
      expect(toast.success).not.toHaveBeenCalled()
      expect(toast.error).not.toHaveBeenCalled()
      expect(onReported).not.toHaveBeenCalled()
    })
  })
})
