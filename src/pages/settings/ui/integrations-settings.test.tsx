import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { toast } from 'sonner'
import type { ConsentResult } from '@/features/integration-access'
import { IntegrationsSettingsPage } from './integrations-settings'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderIntegrations(consentResult: ConsentResult = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const onReported = vi.fn()
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
  render(
    <IntegrationsSettingsPage consentResult={consentResult} onConsentResultReported={onReported} />,
    { wrapper: Wrapper },
  )
  return { onReported }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('IntegrationsSettingsPage', () => {
  it('shows the Google integration under its own heading', async () => {
    renderIntegrations()

    expect(screen.getByRole('heading', { name: 'Integrations' })).toBeInTheDocument()
    expect(await screen.findByText('Google')).toBeInTheDocument()
  })

  describe('after a consent', () => {
    it('reports a successful connection and drops the query string', async () => {
      const { onReported } = renderIntegrations({ connected: 'GOOGLE' })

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
      const { onReported } = renderIntegrations({ error })

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message, expect.anything()))
      expect(toast.success).not.toHaveBeenCalled()
      expect(onReported).toHaveBeenCalled()
    })

    it('reports nothing without a result', async () => {
      const { onReported } = renderIntegrations()

      await screen.findByText('Google')
      expect(toast.success).not.toHaveBeenCalled()
      expect(toast.error).not.toHaveBeenCalled()
      expect(onReported).not.toHaveBeenCalled()
    })
  })
})
