import { useState } from 'react'
import type { FormEvent } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { MeetingUrlInput } from './meeting-url-input'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const MEET = 'https://meet.google.com/abc-mnop-xyz'

beforeEach(() => {
  vi.clearAllMocks()
})

function Harness({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <label htmlFor="meetingUrl">Meeting link</label>
      <MeetingUrlInput
        id="meetingUrl"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </>
  )
}

describe('MeetingUrlInput', () => {
  it('offers no copy button while the field is empty', () => {
    render(<Harness />)

    expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument()
  })

  it('copies the link and confirms with a check mark', async () => {
    const user = userEvent.setup()
    render(<Harness initial={MEET} />)

    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    await expect(navigator.clipboard.readText()).resolves.toBe(MEET)
    expect(screen.getByRole('button', { name: 'Link copied' })).toBeInTheDocument()
  })

  it('reverts the confirmation to Copy link after a moment', async () => {
    const user = userEvent.setup()
    render(<Harness initial={MEET} />)

    await user.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(screen.getByRole('button', { name: 'Link copied' })).toBeInTheDocument()

    expect(
      await screen.findByRole('button', { name: 'Copy link' }, { timeout: 3000 }),
    ).toBeInTheDocument()
  })

  it('tells the tutor when the clipboard refuses', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'))
    render(<Harness initial={MEET} />)

    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Could not copy the link.'))
  })

  it('never submits the surrounding form', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Harness initial={MEET} />
      </form>,
    )

    await user.click(screen.getByRole('button', { name: 'Copy link' }))

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('marks a pasted Google Meet link with the Meet logo', async () => {
    render(<Harness />)

    await userEvent.type(
      screen.getByLabelText('Meeting link'),
      'https://meet.google.com/abc-mnop-xyz',
    )

    expect(await screen.findByRole('img', { name: 'Google Meet' })).toBeInTheDocument()
  })

  it('shows the Meet logo for a link it opens with', () => {
    render(<Harness initial="https://meet.google.com/abc-mnop-xyz" />)

    expect(screen.getByRole('img', { name: 'Google Meet' })).toBeInTheDocument()
  })

  it('leaves other links unmarked', () => {
    render(<Harness initial="https://zoom.us/j/123" />)

    expect(screen.queryByRole('img', { name: 'Google Meet' })).not.toBeInTheDocument()
  })
})
