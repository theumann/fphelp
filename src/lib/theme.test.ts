import { afterEach, describe, expect, it, vi } from 'vitest'

import { THEME_SCRIPT, THEME_STORAGE_KEY } from './theme'

/**
 * Runs `THEME_SCRIPT` — the serialised string, exactly as it is put in `<head>` — against
 * stubbed browser globals.
 *
 * The point is the string, not the function: `applyTheme` works when imported whatever it
 * references, but the script runs with nothing but browser globals in scope. If someone
 * makes it use a module constant, this fails with the `ReferenceError` the page would
 * otherwise swallow silently.
 */
function run({ stored, osDark }: { stored: string | null | Error; osDark: boolean }) {
  const attributes = new Map<string, string>()
  vi.stubGlobal('window', {
    localStorage: {
      getItem(key: string) {
        if (stored instanceof Error) throw stored
        return key === THEME_STORAGE_KEY ? stored : null
      },
    },
    matchMedia: (query: string) => ({ matches: query === '(prefers-color-scheme: dark)' && osDark }),
  })
  vi.stubGlobal('document', {
    documentElement: { setAttribute: (name: string, value: string) => attributes.set(name, value) },
  })
  new Function(THEME_SCRIPT)()
  return attributes.get('data-theme')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('THEME_SCRIPT', () => {
  it('follows the OS when nothing is stored', () => {
    expect(run({ stored: null, osDark: true })).toBe('dark')
    expect(run({ stored: null, osDark: false })).toBe('light')
  })

  it('lets a stored choice override the OS either way', () => {
    expect(run({ stored: 'dark', osDark: false })).toBe('dark')
    expect(run({ stored: 'light', osDark: true })).toBe('light')
  })

  it('treats an unknown stored value as System', () => {
    expect(run({ stored: 'purple', osDark: true })).toBe('dark')
  })

  it('falls back to the OS when storage throws', () => {
    expect(run({ stored: new Error('SecurityError'), osDark: true })).toBe('dark')
  })
})
