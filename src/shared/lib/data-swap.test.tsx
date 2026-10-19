import { render, screen, waitFor } from '@testing-library/react'
import { motion } from 'framer-motion'
import { DataSwap } from './data-swap'
import { dataState } from './data-state'
import { useEntranceVariants } from './motion'

const branchOf = (text: string) => screen.getByText(text).parentElement as HTMLElement

function Row({ children }: { children: string }) {
  const { item } = useEntranceVariants()
  return <motion.p variants={item}>{children}</motion.p>
}

describe('DataSwap', () => {
  it('leaves the branch present on mount to the page entrance', () => {
    render(
      <DataSwap state="success">
        <p>Content</p>
      </DataSwap>,
    )

    expect(branchOf('Content').style.opacity).toBe('1')
  })

  it('plays the entrance for a branch that arrives later and drops the old one', async () => {
    const { rerender } = render(
      <DataSwap state="pending">
        <p>Loading</p>
      </DataSwap>,
    )

    rerender(
      <DataSwap state="success">
        <p>Content</p>
      </DataSwap>,
    )

    expect(branchOf('Content').style.opacity).toBe('0')
    await waitFor(() => expect(screen.queryByText('Loading')).not.toBeInTheDocument())
    await waitFor(() => expect(branchOf('Content').style.opacity).toBe('1'))
  })

  it('keeps the branch when the state does not change', () => {
    const { rerender } = render(
      <DataSwap state="success">
        <p>Page 1</p>
      </DataSwap>,
    )

    rerender(
      <DataSwap state="success">
        <p>Page 2</p>
      </DataSwap>,
    )

    expect(screen.getByText('Page 2')).toBeInTheDocument()
    expect(branchOf('Page 2').style.opacity).toBe('1')
  })

  it('staggers the items of a list in on mount', async () => {
    render(
      <DataSwap state="success" reveal="items">
        <Row>First</Row>
        <Row>Second</Row>
      </DataSwap>,
    )

    expect(screen.getByText('First').style.opacity).toBe('0')
    await waitFor(() => expect(screen.getByText('Second').style.opacity).toBe('1'))
  })
})

describe('dataState', () => {
  it('maps the query status to a branch', () => {
    expect(dataState('pending')).toBe('pending')
    expect(dataState('error', true)).toBe('error')
    expect(dataState('success')).toBe('success')
    expect(dataState('success', true)).toBe('empty')
  })
})
