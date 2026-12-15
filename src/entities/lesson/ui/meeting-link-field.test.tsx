import { useState } from 'react'
import type { ComponentProps } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MeetingLinkField } from './meeting-link-field'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
function SettingsLink({ children, ...props }: ComponentProps<'a'>) {
  return (
    <a href="/settings/integrations" {...props}>
      {children}
    </a>
  )
}

const connect = <SettingsLink />

const MEET = 'https://meet.google.com/abc-mnop-xyz'
const ZOOM = 'https://us05web.zoom.us/j/85746065432?pwd=abc'

type Meetings = ComponentProps<typeof MeetingLinkField>['meetings']

const BOTH = { GOOGLE_MEET: true, ZOOM: true }
const NONE = { GOOGLE_MEET: false, ZOOM: false }

function Harness({
  initial = '',
  onChange,
  meetings,
}: {
  initial?: string
  onChange?: (value: string) => void
  meetings?: Meetings
}) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <label htmlFor="meetingUrl">Meeting link</label>
      <MeetingLinkField
        id="meetingUrl"
        value={value}
        onChange={(next) => {
          setValue(next)
          onChange?.(next)
        }}
        meetings={meetings}
      />
    </>
  )
}

const available: Meetings = { available: BOTH, pending: null, onCreate: vi.fn(), connect }

describe('MeetingLinkField', () => {
  it('always accepts typing', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)

    const input = screen.getByLabelText('Meeting link')
    expect(input).toBeEnabled()
    await user.type(input, 'h')

    expect(onChange).toHaveBeenLastCalledWith('h')
  })

  it('shows a Meet link as label and code while the input is not focused', () => {
    render(<Harness initial={MEET} />)

    expect(screen.getByText('Google Meet')).toBeInTheDocument()
    expect(screen.getByText('abc-mnop-xyz')).toBeInTheDocument()
    expect(screen.getByLabelText('Meeting link')).toHaveValue(MEET)
  })

  it('swaps the pretty row for the raw URL on focus', async () => {
    const user = userEvent.setup()
    render(<Harness initial={MEET} />)

    await user.click(screen.getByLabelText('Meeting link'))

    expect(screen.queryByText('abc-mnop-xyz')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Meeting link'), '?x=1')
    expect(screen.getByLabelText('Meeting link')).toHaveValue(`${MEET}?x=1`)
  })

  it('shows a Zoom link as label and meeting number without the passcode', () => {
    render(<Harness initial={ZOOM} />)

    expect(screen.getByText('Zoom')).toBeInTheDocument()
    expect(screen.getByText('85746065432')).toBeInTheDocument()
    expect(screen.queryByText(/pwd/)).toBeNull()
  })

  it('shows host and path for any other link', () => {
    render(<Harness initial="https://teams.example/l/1" />)

    expect(screen.getByText('teams.example')).toBeInTheDocument()
    expect(screen.getByText('/l/1')).toBeInTheDocument()
  })

  it('shows no pretty row for text that is not a URL', () => {
    render(<Harness initial="not a url" />)

    expect(screen.getByLabelText('Meeting link')).toHaveValue('not a url')
    expect(screen.queryByText('Google Meet')).toBeNull()
  })

  it('clears the link and focuses the input on remove', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={MEET} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'Remove link' }))

    expect(onChange).toHaveBeenCalledWith('')
    expect(screen.getByLabelText('Meeting link')).toHaveFocus()
  })

  it('copies from the focused input without blurring it first', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.type(screen.getByLabelText('Meeting link'), 'https://zoom.us/j/1')
    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    await expect(navigator.clipboard.readText()).resolves.toBe('https://zoom.us/j/1')
  })

  it('creates a Google Meet link from the menu', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(<Harness meetings={{ available: BOTH, pending: null, onCreate, connect }} />)

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Google Meet' }))

    expect(onCreate).toHaveBeenCalledExactlyOnceWith('GOOGLE_MEET')
  })

  it('creates a Zoom link from the menu', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(<Harness meetings={{ available: BOTH, pending: null, onCreate, connect }} />)

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Zoom' }))

    expect(onCreate).toHaveBeenCalledExactlyOnceWith('ZOOM')
  })

  it('lists Google Meet before Zoom', async () => {
    const user = userEvent.setup()
    render(<Harness meetings={available} />)

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))

    const items = await screen.findAllByRole('menuitem')
    expect(items.map((item) => item.textContent)).toEqual(['Google Meet', 'Zoom'])
  })

  it('offers to connect Zoom while Google Meet is ready', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(
      <Harness
        meetings={{
          available: { GOOGLE_MEET: true, ZOOM: false },
          pending: null,
          onCreate,
          connect,
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))

    const zoom = await screen.findByRole('menuitem', { name: /Zoom/ })
    expect(zoom).toHaveTextContent('Connect')
    expect(zoom).toHaveAttribute('href', '/settings/integrations')
    expect(screen.getByRole('menuitem', { name: 'Google Meet' })).not.toHaveTextContent('Connect')
  })

  it('sends the tutor to settings when Google Meet is not connected', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(<Harness meetings={{ available: NONE, pending: null, onCreate, connect }} />)

    await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
    const item = await screen.findByRole('menuitem', { name: /Google Meet/ })

    expect(item).toHaveTextContent('Connect')
    expect(item).toHaveAttribute('href', '/settings/integrations')
    await user.click(item)
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('offers no provider menu without meeting platforms', () => {
    render(<Harness />)

    expect(screen.queryByRole('button', { name: 'Generate a meeting' })).not.toBeInTheDocument()
  })

  it('shows an icon-only trigger named Generate a meeting', () => {
    render(<Harness meetings={available} />)

    const trigger = screen.getByRole('button', { name: 'Generate a meeting' })
    expect(trigger).toHaveTextContent('')
    expect(within(trigger).queryByRole('img')).toBeNull()
  })

  it('uses the paste-or-generate placeholder only where a link can be created', () => {
    const { unmount } = render(<Harness meetings={available} />)
    expect(screen.getByLabelText('Meeting link')).toHaveAttribute(
      'placeholder',
      'Paste a link or generate a meeting',
    )
    unmount()

    render(<Harness />)
    expect(screen.getByLabelText('Meeting link')).toHaveAttribute(
      'placeholder',
      'https://meet.example.com/…',
    )
  })

  it('puts the provider menu inside the input bar', () => {
    render(<Harness meetings={available} />)

    const group = screen.getByLabelText('Meeting link').closest('[data-slot="input-group"]')
    expect(group).not.toBeNull()
    expect(
      within(group as HTMLElement).getByRole('button', { name: 'Generate a meeting' }),
    ).toBeInTheDocument()
  })

  it('opens the provider menu from the keyboard', async () => {
    const user = userEvent.setup()
    render(<Harness meetings={available} />)

    screen.getByRole('button', { name: 'Generate a meeting' }).focus()
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('menuitem', { name: 'Google Meet' })).toBeInTheDocument()
  })

  it('drops the provider menu while the field has a value', () => {
    render(<Harness initial={MEET} meetings={available} />)

    expect(screen.queryByRole('button', { name: 'Generate a meeting' })).toBeNull()
  })

  it('shows progress and locks the field while the link is created', () => {
    render(
      <Harness
        meetings={{ available: BOTH, pending: 'GOOGLE_MEET', onCreate: vi.fn(), connect }}
      />,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Creating a Google Meet link…')
    expect(screen.getByLabelText('Meeting link')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Generate a meeting' })).toBeNull()
  })

  it('names Zoom while a Zoom link is created', () => {
    render(<Harness meetings={{ available: BOTH, pending: 'ZOOM', onCreate: vi.fn(), connect }} />)

    expect(screen.getByRole('status')).toHaveTextContent('Creating a Zoom link…')
  })

  describe('generation focus', () => {
    function setup() {
      const user = userEvent.setup()
      const onChange = vi.fn()
      const props = { id: 'meetingUrl', onChange }
      const view = (value: string, pending: boolean) => (
        <>
          <input aria-label="Other" />
          <MeetingLinkField
            {...props}
            value={value}
            meetings={{
              available: BOTH,
              pending: pending ? 'GOOGLE_MEET' : null,
              onCreate: vi.fn(),
              connect,
            }}
          />
        </>
      )
      const { rerender } = render(view('', false))
      const create = async () => {
        await user.click(screen.getByRole('button', { name: 'Generate a meeting' }))
        await user.click(await screen.findByRole('menuitem', { name: 'Google Meet' }))
        rerender(view('', true))
      }
      return { user, view, rerender, create }
    }

    it('focuses Copy when the link arrives and focus is nowhere', async () => {
      const { view, rerender, create } = setup()
      await create()

      rerender(view(MEET, false))

      await waitFor(() => expect(screen.getByRole('button', { name: 'Copy link' })).toHaveFocus())
    })

    it('leaves focus alone when the tutor moved to another field', async () => {
      const { user, view, rerender, create } = setup()
      await create()
      await user.click(screen.getByLabelText('Other'))

      rerender(view(MEET, false))

      expect(screen.getByLabelText('Other')).toHaveFocus()
    })

    it('disarms after a failed generation', async () => {
      const { view, rerender, create } = setup()
      await create()
      rerender(view('', false))

      expect(screen.getByRole('button', { name: 'Generate a meeting' })).toHaveFocus()
      rerender(view(MEET, false))

      expect(screen.getByRole('button', { name: 'Copy link' })).not.toHaveFocus()
    })
  })

  describe('start icon while generating', () => {
    function view(value: string, pending: boolean) {
      return (
        <MeetingLinkField
          id="meetingUrl"
          value={value}
          onChange={vi.fn()}
          meetings={{
            available: BOTH,
            pending: pending ? 'GOOGLE_MEET' : null,
            onCreate: vi.fn(),
            connect,
          }}
        />
      )
    }

    it('keeps the link icon and shows no Meet logo while pending', () => {
      render(view('', true))

      expect(screen.queryByRole('img', { name: 'Google Meet' })).toBeNull()
      expect(within(screen.getByRole('status')).queryByRole('img')).toBeNull()
      expect(screen.getByRole('status')).toHaveTextContent('Creating a Google Meet link…')
    })

    it('switches to a single Meet logo once the link exists', async () => {
      const { rerender } = render(view('', true))

      rerender(view(MEET, false))

      await waitFor(() =>
        expect(screen.getAllByRole('img', { name: 'Google Meet' })).toHaveLength(1),
      )
      expect(await screen.findByText('abc-mnop-xyz')).toBeInTheDocument()
    })

    it('fades the trigger out for the spinner once generation starts', async () => {
      const { rerender } = render(view('', false))

      rerender(view('', true))

      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Generate a meeting' })).toBeNull(),
      )
    })

    it('makes the vanishing trigger inert', () => {
      const { rerender } = render(view('', false))

      rerender(view('', true))

      const exiting = screen.getByRole('button', { name: 'Generate a meeting' })
      expect(exiting.closest('[inert]')).not.toBeNull()
    })

    it('keeps the link icon and brings the trigger back when generation fails', async () => {
      const { rerender } = render(view('', true))

      rerender(view('', false))

      expect(screen.queryByRole('img', { name: 'Google Meet' })).toBeNull()
      expect(screen.getByRole('button', { name: 'Generate a meeting' })).toBeInTheDocument()
    })
  })

  it('keeps Copy and Remove as direct children of the input addon', () => {
    render(<Harness initial={MEET} />)

    for (const name of ['Copy link', 'Remove link']) {
      expect(screen.getByRole('button', { name }).parentElement).toHaveAttribute(
        'data-slot',
        'input-group-addon',
      )
    }
  })

  it('keeps focus in the input when Copy or Remove is pressed', () => {
    render(<Harness initial={MEET} />)

    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Copy link' }))).toBe(false)
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Remove link' }))).toBe(false)
  })

  it.each([' ', '{ArrowDown}'])('opens the provider menu with %s', async (key) => {
    const user = userEvent.setup()
    render(<Harness meetings={available} />)

    screen.getByRole('button', { name: 'Generate a meeting' }).focus()
    await user.keyboard(key)

    expect(await screen.findByRole('menuitem', { name: 'Google Meet' })).toBeInTheDocument()
  })

  it('keeps one live region mounted and swaps only its text', () => {
    const props = { id: 'meetingUrl', value: '', onChange: vi.fn() }
    const { rerender } = render(
      <MeetingLinkField {...props} meetings={{ ...available!, pending: null }} />,
    )
    const region = screen.getByRole('status')
    expect(region).toHaveTextContent('')

    rerender(<MeetingLinkField {...props} meetings={{ ...available!, pending: 'GOOGLE_MEET' }} />)

    expect(screen.getByRole('status')).toBe(region)
    expect(region).toHaveTextContent('Creating a Google Meet link…')
  })

  it('treats a whitespace-only value as empty', () => {
    render(<Harness initial="   " meetings={available} />)

    expect(screen.getByRole('button', { name: 'Generate a meeting' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copy link' })).toBeNull()
  })

  it('hides the pretty row from assistive tech', () => {
    render(<Harness initial={MEET} />)

    expect(screen.getByText('abc-mnop-xyz').parentElement).toHaveAttribute('aria-hidden', 'true')
  })

  it('does not move focus on mount', () => {
    render(<Harness initial={MEET} meetings={available} />)

    expect(document.body).toHaveFocus()
  })
})
