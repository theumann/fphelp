'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import {
  readPreference,
  setPreference,
  THEME_CHANGE_EVENT,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from '@/lib/theme'

const LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) onChange()
  }
  window.addEventListener(THEME_CHANGE_EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

/**
 * The nav's light/dark switch: one icon button opening System / Light / Dark.
 *
 * A menu rather than a button that cycles, because a cycle through three states has a step
 * that visibly does nothing — `system` → `light` on a light OS — and reads as broken. A
 * segmented control would say it all at once, but the bar has no room for three more
 * buttons at 390px.
 *
 * The server cannot know the stored choice, so it renders the `system` icon and the client
 * corrects it after hydration (`useSyncExternalStore`'s server snapshot). Only the icon can
 * be briefly wrong; the page's colours are already right, set by the inline script.
 *
 * Expected to move into a settings menu once one exists.
 */
export function ThemeSwitch() {
  const preference = useSyncExternalStore(subscribe, readPreference, () => 'system' as const)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="theme-menu"
        aria-label={`Theme: ${LABELS[preference]}`}
        title={`Theme: ${LABELS[preference]}`}
        onClick={() => setOpen((value) => !value)}
        className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground"
      >
        <ThemeIcon preference={preference} />
      </button>
      {open ? (
        <div
          id="theme-menu"
          className="absolute right-0 top-full z-20 mt-1 flex w-36 flex-col gap-0.5 rounded-lg border border-line bg-surface p-1 shadow-lg"
        >
          {THEME_PREFERENCES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={preference === option}
              onClick={() => {
                setPreference(option)
                setOpen(false)
              }}
              className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm ${
                preference === option
                  ? 'bg-surface-muted font-medium text-foreground'
                  : 'text-muted hover:bg-surface-muted hover:text-foreground'
              }`}
            >
              <ThemeIcon preference={option} />
              {LABELS[option]}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ThemeIcon({ preference }: { preference: ThemePreference }) {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {preference === 'light' ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </>
      ) : preference === 'dark' ? (
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      ) : (
        <>
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </>
      )}
    </svg>
  )
}
