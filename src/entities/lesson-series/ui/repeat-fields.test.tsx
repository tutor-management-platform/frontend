import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useTranslation } from 'react-i18next'
import { i18n } from '@/app/i18n'
import { defaultRepeat, repeatError } from '../model/repeat'
import { RepeatFields } from './repeat-fields'

function Fields() {
  const { t, i18n } = useTranslation()
  const [date, setDate] = useState('2026-09-01')
  const [value, setValue] = useState(() => defaultRepeat(date))
  return (
    <>
      <button onClick={() => setDate('2026-09-04')}>Move to Friday</button>
      <RepeatFields
        id="repeat"
        value={value}
        onChange={setValue}
        date={date}
        error={repeatError(t, value, date, i18n.language)}
      />
    </>
  )
}

function renderFields() {
  render(<Fields />)
  return userEvent.setup()
}

const day = (name: string) => screen.getByRole('button', { name })

const pressedDays = () =>
  ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].filter(
    (name) => day(name).getAttribute('aria-pressed') === 'true',
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-08-20T10:00:00Z') })
})

afterEach(async () => {
  await i18n.changeLanguage('en')
})

describe('RepeatFields', () => {
  it('repeats on the weekday of the date and follows a changed date', async () => {
    const user = renderFields()

    expect(pressedDays()).toEqual(['Tuesday'])
    await user.click(screen.getByRole('button', { name: 'Move to Friday' }))

    expect(pressedDays()).toEqual(['Friday'])
  })

  it('keeps the days the tutor picked when the date changes', async () => {
    const user = renderFields()

    await user.click(day('Thursday'))
    await user.click(screen.getByRole('button', { name: 'Move to Friday' }))

    expect(pressedDays()).toEqual(['Tuesday', 'Thursday'])
  })

  it('takes days from the keyboard', async () => {
    const user = renderFields()

    day('Tuesday').focus()
    await user.keyboard('{ArrowRight}')
    expect(day('Wednesday')).toHaveFocus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}{Enter}')

    expect(pressedDays()).toEqual(['Tuesday', 'Wednesday', 'Thursday'])
  })

  it('does not release the last pressed day', async () => {
    const user = renderFields()

    await user.click(day('Tuesday'))

    expect(pressedDays()).toEqual(['Tuesday'])
  })

  it.each([
    ['en', 'SunMonTueWedThuFriSat', 'Tuesday'],
    ['uk', 'пнвтсрчтптсбнд', 'вівторок'],
    ['pl', 'pon.wt.śr.czw.pt.sob.niedz.', 'wtorek'],
  ])(
    'names and orders the days as the interface language does: %s',
    async (code, days, tuesday) => {
      await i18n.changeLanguage(code)
      renderFields()

      expect(day(tuesday)).toHaveAttribute('aria-pressed', 'true')
      expect(day(tuesday).parentElement).toHaveTextContent(days)
    },
  )

  it('sums up the lessons and counts them again with every change', async () => {
    const user = renderFields()

    expect(screen.getByText('13 lessons, from September 1 to November 24')).toBeInTheDocument()
    await user.click(screen.getByRole('combobox', { name: 'How often' }))
    await user.click(await screen.findByRole('option', { name: 'Every 2 weeks' }))
    expect(screen.getByText('7 lessons, from September 1 to November 24')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Last day'))
    expect(screen.getByRole('alert')).toHaveTextContent('Pick the last day.')
    expect(screen.getByLabelText('Last day')).toBeInvalid()
    await user.type(screen.getByLabelText('Last day'), '2026-09-15')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('2 lessons, from September 1 to September 15')).toBeInTheDocument()
  })

  it('ends after a number of lessons', async () => {
    const user = renderFields()

    await user.click(screen.getByRole('button', { name: 'After some lessons' }))
    expect(screen.getByText('10 lessons, from September 1 to November 3')).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Number of lessons'))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a number from 1 to 53.')
    await user.type(screen.getByLabelText('Number of lessons'), '1')

    expect(screen.getByText('1 lesson on September 1')).toBeInTheDocument()
  })

  it('goes back to the last day with the date it had', async () => {
    const user = renderFields()

    await user.click(screen.getByRole('button', { name: 'After some lessons' }))
    await user.click(screen.getByRole('button', { name: 'On a date' }))

    expect(screen.getByLabelText('Last day')).toHaveValue('2026-11-24')
  })
})
