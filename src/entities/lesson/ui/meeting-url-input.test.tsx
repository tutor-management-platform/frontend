import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MeetingUrlInput } from './meeting-url-input'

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
  it('marks a pasted Google Meet link with the Meet logo', async () => {
    render(<Harness />)

    await userEvent.type(screen.getByLabelText('Meeting link'), 'https://meet.google.com/abc-mnop-xyz')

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
