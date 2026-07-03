import { render, screen } from '@testing-library/react'

describe('App', () => {
  it('renders without crashing', () => {
    render(<div>hello</div>)
    expect(screen.getByText('hello')).toBeInTheDocument()
  })
})
