import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import {
  balanceResponse,
  monthlyFigureResponse,
  pageResponse,
  paymentResponse,
  studentResponse,
  userResponse,
  UUID,
} from '@/test/fixtures'
import { FinancesPage } from './index'

function renderFinances({
  balances = [balanceResponse()],
  payments = [paymentResponse({ note: 'For November' })],
  figures = [monthlyFigureResponse({ month: '2026-10-01', earned: '180.00', received: '0' }), monthlyFigureResponse()],
  figureFailures = 0,
  pageSize,
}: {
  balances?: ReturnType<typeof balanceResponse>[]
  payments?: ReturnType<typeof paymentResponse>[]
  figures?: ReturnType<typeof monthlyFigureResponse>[]
  // How many /finance/monthly requests fail before it answers.
  figureFailures?: number
  pageSize?: number
} = {}) {
  const deleted: string[] = []
  const requests: URLSearchParams[] = []
  const recorded: unknown[] = []
  let failures = figureFailures

  server.use(
    http.get('*/api/users/me', () =>
      HttpResponse.json(userResponse({ timezone: 'Europe/Warsaw', locale: 'en' })),
    ),
    http.get('*/api/students', () =>
      HttpResponse.json(pageResponse([studentResponse({ fullName: 'Marta Lis' })])),
    ),
    http.get('*/api/balances', () => HttpResponse.json(balances)),
    http.get('*/api/finance/monthly', () =>
      failures-- > 0 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(figures),
    ),
    http.get('*/api/payments', ({ request }) => {
      const query = new URL(request.url).searchParams
      requests.push(query)
      const size = pageSize ?? Number(query.get('size'))
      const inMonth = payments.filter(
        (payment) =>
          !deleted.includes(payment.id) &&
          payment.paidOn >= String(query.get('from')) &&
          payment.paidOn <= String(query.get('to')),
      )
      const page = Number(query.get('page'))
      return HttpResponse.json({
        content: inMonth.slice(page * size, (page + 1) * size),
        page,
        size,
        totalElements: inMonth.length,
        totalPages: Math.ceil(inMonth.length / size),
      })
    }),
    http.post('*/api/payments', async ({ request }) => {
      const body = await request.json()
      recorded.push(body)
      return HttpResponse.json(paymentResponse({ id: UUID.otherStudent, ...(body as object) }), {
        status: 201,
      })
    }),
    http.delete('*/api/payments/:paymentId', ({ params }) => {
      deleted.push(String(params.paymentId))
      return new HttpResponse(null, { status: 204 })
    }),
  )

  const rootRoute = createRootRoute({ component: Outlet })
  const financesRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/finances',
    component: FinancesPage,
  })
  const studentRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/students/$studentId',
    component: () => <div>student stub</div>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([financesRoute, studentRoute]),
    history: createMemoryHistory({ initialEntries: ['/finances'] }),
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { deleted, requests, recorded }
}

function region(heading: string | RegExp): HTMLElement {
  return screen.getByRole('heading', { name: heading }).closest('[data-slot="card"]') as HTMLElement
}

describe('FinancesPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-15T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('leads with what students owe and what came in this month', async () => {
    renderFinances()

    await screen.findByRole('heading', { name: 'Received in November' })
    const owed = region('Owed to you')
    expect(await within(owed).findByText(/^zł\s?70\.00$/)).toBeInTheDocument()
    expect(within(owed).getByText('1 student')).toBeInTheDocument()
    const received = region('Received in November')
    expect(await within(received).findByText(/^zł\s?200\.00$/)).toBeInTheDocument()
    expect(within(received).getByText('1 payment')).toBeInTheDocument()
  })

  it('says in words who owes and who prepaid', async () => {
    renderFinances({
      balances: [
        balanceResponse(),
        balanceResponse({ tutorStudentId: UUID.otherRosterEntry, balance: '50.00', paid: '320.00' }),
      ],
    })

    const marta = (await screen.findByRole('link', { name: 'Marta Lis' })).closest('li') as HTMLElement
    expect(within(marta).getByText('Owes')).toBeInTheDocument()
    expect(within(marta).getByText(/^zł\s?70\.00$/)).toBeInTheDocument()
    const unknown = screen.getByText('Unknown student').closest('li') as HTMLElement
    expect(within(unknown).getByText('Prepaid')).toBeInTheDocument()
    expect(within(unknown).queryByRole('link')).not.toBeInTheDocument()
  })

  it('folds settled students away until asked', async () => {
    const user = userEvent.setup()
    renderFinances({ balances: [balanceResponse({ balance: '0.00', paid: '270.00' })] })

    expect(await screen.findByText('Nobody owes you')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Marta Lis' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show settled (1)' }))

    expect(await screen.findByRole('link', { name: 'Marta Lis' })).toBeInTheDocument()
    expect(screen.getByText('Settled')).toBeInTheDocument()
  })

  it('records a payment for a debtor with the debt filled in', async () => {
    const user = userEvent.setup()
    const { recorded } = renderFinances()

    await user.click(await screen.findByRole('button', { name: 'Record payment: Marta Lis' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Amount')).toHaveValue('70.00')
    expect(within(dialog).getByText(/^Owes zł\s?70\.00$/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }))

    await waitFor(() =>
      expect(recorded).toEqual([
        {
          tutorStudentId: UUID.rosterEntry,
          amount: '70.00',
          currency: 'PLN',
          method: 'CASH',
          paidOn: '2026-11-15',
          note: null,
        },
      ]),
    )
  })

  it('pages back month by month down to the month the account was created', async () => {
    const user = userEvent.setup()
    const { requests } = renderFinances({
      payments: [
        paymentResponse({ note: 'For November' }),
        paymentResponse({ id: UUID.otherStudent, paidOn: '2026-10-20', note: 'For October' }),
      ],
    })
    const previous = await screen.findByRole('button', { name: 'Previous month' })
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()

    await user.click(previous)
    expect(await screen.findByText('For October')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('For November')).not.toBeInTheDocument())
    expect(requests.at(-1)?.get('from')).toBe('2026-10-01')

    for (let step = 0; step < 3; step += 1) await user.click(previous)
    expect(await screen.findByRole('heading', { name: 'Received in July' })).toBeInTheDocument()
    await waitFor(() => expect(previous).toBeDisabled())
  })

  it('totals every payment of the month, not just the first page', async () => {
    renderFinances({
      pageSize: 1,
      payments: [
        paymentResponse({ note: 'First' }),
        paymentResponse({ id: UUID.otherStudent, paidOn: '2026-11-02', note: 'Second' }),
      ],
    })

    expect(await screen.findByText('Second')).toBeInTheDocument()
    expect(within(region('Received in November')).getByText(/^zł\s?400\.00$/)).toBeInTheDocument()
    expect(screen.getByText('2 payments')).toBeInTheDocument()
  })

  it('offers to record a payment in a month without any', async () => {
    renderFinances({ balances: [], payments: [] })

    expect(await screen.findByText('No payments in November')).toBeInTheDocument()
    expect(screen.getByText('Nothing yet')).toBeInTheDocument()
    expect(screen.getByText('No balances yet')).toBeInTheDocument()
  })

  it('compares what lessons earned with what came in, month by month', async () => {
    renderFinances()

    const table = await screen.findByRole('table', { name: 'Earned and received by month' })
    const november = within(table).getByRole('row', { name: /November 2026/ })
    expect(within(november).getByText(/^zł\s?270\.00$/)).toBeInTheDocument()
    expect(within(november).getByText(/^zł\s?200\.00$/)).toBeInTheDocument()
    const october = within(table).getByRole('row', { name: /October 2026/ })
    expect(within(october).getByText(/^zł\s?180\.00$/)).toBeInTheDocument()
  })

  it('splits the month it shows by payment method', async () => {
    renderFinances({
      payments: [
        paymentResponse({ method: 'CASH', amount: '120.00' }),
        paymentResponse({ id: UUID.otherStudent, method: 'CARD', amount: '80.00' }),
      ],
    })

    await screen.findByRole('heading', { name: 'Earned and received' })
    const card = region('Earned and received')
    expect(await within(card).findByText('Received by method')).toBeInTheDocument()
    const cash = within(card).getByRole('progressbar', { name: 'Cash' })
    expect(cash).toHaveAttribute('aria-valuenow', '60')
    expect(within(card).getByRole('progressbar', { name: 'Card' })).toHaveAttribute('aria-valuenow', '40')
  })

  it('switches currency only when the figures hold more than one', async () => {
    const user = userEvent.setup()
    renderFinances({
      figures: [monthlyFigureResponse(), monthlyFigureResponse({ currency: 'EUR', earned: '20.00', received: '0' })],
    })

    const currency = await screen.findByRole('group', { name: 'Currency' })
    await user.click(within(currency).getByRole('button', { name: 'EUR' }))

    const table = screen.getByRole('table', { name: 'Earned and received by month' })
    const november = within(table).getByRole('row', { name: /November 2026/ })
    expect(within(november).getByText(/^€\s?20\.00$/)).toBeInTheDocument()
  })

  it('shows no currency switch for a single currency', async () => {
    renderFinances()

    await screen.findByRole('table', { name: 'Earned and received by month' })
    expect(screen.queryByRole('group', { name: 'Currency' })).not.toBeInTheDocument()
  })

  it('says when there is nothing to chart yet', async () => {
    renderFinances({ figures: [] })

    await screen.findByRole('heading', { name: 'Earned and received' })
    const card = region('Earned and received')
    expect(await within(card).findByText('Nothing to chart yet')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Earned and received by month' })).not.toBeInTheDocument()
  })

  it('offers a retry when the figures fail to load', async () => {
    const user = userEvent.setup()
    renderFinances({ figureFailures: 1 })

    await screen.findByRole('heading', { name: 'Earned and received' })
    const card = region('Earned and received')
    const alert = await within(card).findByRole('alert')
    expect(alert).toHaveTextContent('Could not load the data')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('table', { name: 'Earned and received by month' })).toBeInTheDocument()
  })

  it('deletes a payment after confirmation', async () => {
    const user = userEvent.setup()
    const { deleted } = renderFinances()

    await user.click(await screen.findByRole('button', { name: /^Delete payment zł\s?200\.00 \(Marta Lis/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Marta Lis/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Delete payment' }))

    await waitFor(() => expect(deleted).toEqual([UUID.payment]))
    expect(await screen.findByText('No payments in November')).toBeInTheDocument()
  })
})
