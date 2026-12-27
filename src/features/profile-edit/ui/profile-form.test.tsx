import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { i18n } from '@/app/i18n'
import { toUser } from '@/entities/user'
import { queryKeys, type UserUpdateRequest } from '@/shared/api'
import { userResponse } from '@/test/fixtures'
import { dataResponse, validationFailed } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { ProfileForm } from './profile-form'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const user = userResponse({ locale: 'en', timezone: 'Europe/Warsaw' })

function renderForm(profile = user) {
  const queryClient = testQueryClient()
  const Wrapper = queryWrapper(queryClient)
  render(<ProfileForm user={toUser(profile)} />, { wrapper: Wrapper })
  return { queryClient }
}

function acceptUpdates() {
  const sent: UserUpdateRequest[] = []
  server.use(
    http.put('*/api/v1/users/me', async ({ request }) => {
      const body = (await request.json()) as UserUpdateRequest
      sent.push(body)
      return dataResponse(
        userResponse({
          ...user,
          fullName: body.fullName ?? user.fullName,
          phone: body.phoneNumber ?? null,
          bio: body.bio ?? null,
          timezone: body.timezone ?? user.timezone,
          locale: body.locale ?? user.locale,
        }),
      )
    }),
  )
  return sent
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(async () => {
  await i18n.changeLanguage('en')
})

describe('ProfileForm', () => {
  it('shows the profile, enables Save only after a change, and updates the session', async () => {
    const sent = acceptUpdates()
    const { queryClient } = renderForm()
    const userEvents = userEvent.setup()

    expect(screen.getByLabelText('Full name')).toHaveValue('John Doe')
    expect(screen.getByLabelText('Email')).toHaveValue('ann@example.com')
    expect(screen.getByLabelText('Email')).toBeDisabled()
    expect(screen.getByLabelText('Phone')).toHaveValue('+1234567890')
    expect(screen.getByLabelText('About you')).toHaveValue('Experienced tutor')
    expect(screen.getByLabelText('Time zone')).toHaveValue('Europe/Warsaw')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    const name = screen.getByLabelText('Full name')
    await userEvents.clear(name)
    await userEvents.type(name, 'Ada King')
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Profile saved'))
    expect(sent[0]).toMatchObject({ fullName: 'Ada King', timezone: 'Europe/Warsaw' })
    expect(queryClient.getQueryData(queryKeys.session)).toMatchObject({ fullName: 'Ada King' })
  })

  it('clears the phone and bio left empty', async () => {
    const sent = acceptUpdates()
    renderForm()
    const userEvents = userEvent.setup()

    await userEvents.clear(screen.getByLabelText('Phone'))
    await userEvents.clear(screen.getByLabelText('About you'))
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ phoneNumber: null, bio: null })
  })

  it('asks for a country code before saving a phone number', async () => {
    renderForm()
    const userEvents = userEvent.setup()

    const phone = screen.getByLabelText('Phone')
    await userEvents.clear(phone)
    await userEvents.type(phone, '123 456 789')
    await userEvents.tab()

    expect(
      await screen.findByText('Enter the number with its country code, e.g. +48 123 456 789'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('shows a number the backend could not read on the phone field', async () => {
    server.use(
      http.put('*/api/v1/users/me', () =>
        validationFailed({
          field: 'phoneNumber',
          message: 'value is not a valid phone number',
        }),
      ),
    )
    renderForm()
    const userEvents = userEvent.setup()

    const phone = screen.getByLabelText('Phone')
    await userEvents.clear(phone)
    await userEvents.type(phone, '+48 000')
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('Enter the number with its country code, e.g. +48 123 456 789'),
    ).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('shows each problem on its own field until the field is edited', async () => {
    server.use(
      http.put('*/api/v1/users/me', () =>
        validationFailed(
          { field: 'fullName', message: 'The name is not allowed' },
          { field: 'bio', message: 'The text is not allowed' },
        ),
      ),
    )
    renderForm()
    const userEvents = userEvent.setup()

    await userEvents.type(screen.getByLabelText('Full name'), ' Jr')
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('The name is not allowed')).toBeInTheDocument()
    expect(screen.getByText('The text is not allowed')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toBeInvalid()
    expect(screen.getByLabelText('About you')).toBeInvalid()
    expect(screen.getByLabelText('Phone')).toBeValid()
    expect(toast.error).not.toHaveBeenCalled()

    await userEvents.type(screen.getByLabelText('Full name'), '.')

    expect(screen.queryByText('The name is not allowed')).not.toBeInTheDocument()
    expect(screen.getByText('The text is not allowed')).toBeInTheDocument()
  })

  it('toasts a refusal that names no field', async () => {
    server.use(
      http.put('*/api/v1/users/me', () =>
        HttpResponse.json(
          { status: 400, message: 'A field value is out of the allowed range' },
          { status: 400 },
        ),
      ),
    )
    renderForm()
    const userEvents = userEvent.setup()

    await userEvents.type(screen.getByLabelText('Full name'), ' Jr')
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('A field value is out of the allowed range'),
    )
    expect(screen.getByLabelText('Phone')).toBeValid()
  })

  it('finds a time zone by its city', async () => {
    const sent = acceptUpdates()
    renderForm()
    const userEvents = userEvent.setup()

    const zone = screen.getByLabelText('Time zone')
    await userEvents.clear(zone)
    await userEvents.type(zone, 'new york')
    await userEvents.click(await screen.findByRole('option', { name: 'America/New York' }))
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ timezone: 'America/New_York' })
  })

  it('leaves the stored language and the interface alone when the language is not changed', async () => {
    await i18n.changeLanguage('pl')
    const sent = acceptUpdates()
    renderForm()
    const userEvents = userEvent.setup()

    await userEvents.type(screen.getByLabelText('Imię i nazwisko'), ' Jr')
    await userEvents.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).not.toHaveProperty('locale')
    expect(i18n.language).toBe('pl')
  })

  it('reads a region-tagged locale by its language and keeps it on save', async () => {
    const sent = acceptUpdates()
    renderForm(userResponse({ ...user, locale: 'uk-UA' }))
    const userEvents = userEvent.setup()

    expect(screen.getByText('Українська')).toBeInTheDocument()
    await userEvents.type(screen.getByLabelText('Full name'), ' Jr')
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).not.toHaveProperty('locale')
  })

  it('switches the interface to the language saved', async () => {
    acceptUpdates()
    renderForm()
    const userEvents = userEvent.setup()

    await userEvents.click(screen.getByLabelText('Language'))
    await userEvents.click(await screen.findByRole('option', { name: 'Polski' }))
    await userEvents.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(i18n.language).toBe('pl'))
  })
})
