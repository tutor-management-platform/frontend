import { render, screen } from '@testing-library/react'
import { Faces } from './faces'

// jsdom does not load images, and a photo is shown only once it has loaded.
class LoadedImage {
  complete = true
  naturalWidth = 96
}

const photo = () => document.querySelector('img')?.getAttribute('src')

describe('Faces', () => {
  beforeEach(() => void vi.stubGlobal('Image', LoadedImage))
  afterEach(() => void vi.unstubAllGlobals())

  it('shows three people and counts everyone else', () => {
    const people = ['Anna Ray', 'Mark Levin', 'Olga Kern', 'Den Nowak'].map((fullName) => ({
      fullName,
    }))
    render(<Faces people={people} total={7} locale="en" />)

    const faces = screen.getByRole('img', { name: 'Anna Ray, Mark Levin, Olga Kern, and +4' })
    expect(faces).toHaveTextContent('ARMLOK+4')
  })

  it('keeps the loaded photo when its link is only signed anew', () => {
    const faces = (photoUrl: string) => (
      <Faces people={[{ fullName: 'Anna Ray', photoUrl }]} locale="en" />
    )
    const { rerender } = render(faces('https://files.test/anna.jpg?signature=1'))
    expect(photo()).toBe('https://files.test/anna.jpg?signature=1')

    rerender(faces('https://files.test/anna.jpg?signature=2'))
    expect(photo()).toBe('https://files.test/anna.jpg?signature=1')

    rerender(faces('https://files.test/anna-new.jpg?signature=3'))
    expect(photo()).toBe('https://files.test/anna-new.jpg?signature=3')
  })
})
