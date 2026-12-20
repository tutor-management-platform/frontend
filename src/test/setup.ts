import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { MotionGlobalConfig } from 'framer-motion'
import { afterEach, afterAll, beforeAll, vi } from 'vitest'
import { i18n } from '@/app/i18n'
import { server } from './mocks/server'

configure({ asyncUtilTimeout: 3000 })
MotionGlobalConfig.skipAnimations = true

vi.mock('@tanstack/router-devtools', () => ({ TanStackRouterDevtools: () => null }))

// jsdom has no matchMedia; framer-motion's useReducedMotion needs it
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })
}

// Node 22+ exposes its own global `localStorage`, inert unless the process was
// started with a valid `--localstorage-file`. In the jsdom environment `window`
// IS `globalThis`, so that inert object shadows jsdom's Storage and any bare
// `localStorage.getItem(...)` in a component throws. Install an in-memory
// Storage when the global one has no working API.
function createMemoryStorage(): Storage {
  const entries = new Map<string, string>()
  return {
    get length() {
      return entries.size
    },
    key: (index: number) => [...entries.keys()][index] ?? null,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, String(value)),
    removeItem: (key: string) => void entries.delete(key),
    clear: () => entries.clear(),
  }
}

if (typeof globalThis.localStorage?.getItem !== 'function') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  })
}

beforeAll(async () => {
  server.listen({ onUnhandledRequest: 'error' })
  // Deterministic locale in tests regardless of the runner's navigator language.
  await i18n.changeLanguage('en')
})
afterEach(() => {
  vi.useRealTimers()
  cleanup()
  server.resetHandlers()
  server.events.removeAllListeners()
  localStorage.clear()
})
afterAll(() => server.close())
