import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useTranslation } from 'react-i18next'

import { i18n } from '@/app/i18n'
import { LanguageToggle } from './language-toggle'

function Probe() {
  const { t } = useTranslation()
  return <p>{t('common.cancel')}</p>
}

afterEach(async () => {
  await i18n.changeLanguage('en')
  localStorage.removeItem('i18nextLng')
})

describe('LanguageToggle', () => {
  it('offers every language under its own name', async () => {
    const user = userEvent.setup()
    render(<LanguageToggle />)

    await user.click(screen.getByRole('button', { name: 'Language' }))

    expect(
      (await screen.findAllByRole('menuitemradio')).map((item) => item.textContent),
    ).toEqual(['English', 'Українська', 'Polski'])
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('switches the whole interface to Polish and remembers it', async () => {
    const user = userEvent.setup()
    render(
      <>
        <LanguageToggle />
        <Probe />
      </>,
    )

    await user.click(screen.getByRole('button', { name: 'Language' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Polski' }))

    await waitFor(() => expect(screen.getByText('Anuluj')).toBeInTheDocument())
    expect(i18n.resolvedLanguage).toBe('pl')
    expect(localStorage.getItem('i18nextLng')).toBe('pl')
    expect(screen.getByRole('button', { name: 'Język' })).toBeInTheDocument()
  })
})
