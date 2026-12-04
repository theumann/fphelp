'use client'

import { useLayoutEffect } from 'react'

import { applyTheme, THEME_CHANGE_EVENT, THEME_COLORS, THEME_STORAGE_KEY } from '@/lib/theme'

/**
 * Keeps `<html>` on the right theme after the inline script's first pass. Renders nothing.
 *
 * In the root layout rather than inside the switch, because the switch is only on pages
 * with a nav — `/signin` and the 404 have none, and still have to follow the OS and other
 * tabs.
 *
 * Re-applies on: mount (React's dev Strict Mode remount strips the script's attributes from
 * `<html>`), the OS scheme changing while the preference is `system`, the switch in this tab,
 * and the switch in another tab (`storage` fires only in the *other* tabs).
 *
 * `useLayoutEffect` so the remount's correction lands before paint; see Next's "Preventing
 * flash before hydration" guide.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    function sync() {
      applyTheme()
      const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
      // Both tags, whatever their `media`: an override has to win over the OS in either one.
      for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
        meta.setAttribute('content', THEME_COLORS[theme])
      }
    }

    function onStorage(event: StorageEvent) {
      if (event.key === THEME_STORAGE_KEY || event.key === null) sync()
    }

    sync()
    media.addEventListener('change', sync)
    window.addEventListener(THEME_CHANGE_EVENT, sync)
    window.addEventListener('storage', onStorage)
    return () => {
      media.removeEventListener('change', sync)
      window.removeEventListener(THEME_CHANGE_EVENT, sync)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return null
}
