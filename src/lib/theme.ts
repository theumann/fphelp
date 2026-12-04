/**
 * The light/dark theme: which one the owner chose, and applying it to `<html>`.
 *
 * Three preferences, two themes. `system` follows `prefers-color-scheme` and is the default,
 * so nobody who never touches the switch sees any change. `light` and `dark` are explicit
 * overrides, stored per browser in `localStorage` — deliberately not on the account: the
 * right theme depends on the screen, and co-owners can share a device.
 *
 * Applying it sets `data-theme` on `<html>` to the **resolved** theme, `light` or `dark` —
 * never `system`. That attribute is the only thing CSS reads: the dark tokens in
 * `globals.css` and Tailwind's `dark:` variant both key off it. What was *chosen* lives only
 * in storage, which is where the switch reads it from.
 *
 * It runs in two places. The inline script in the root layout runs it while the HTML is
 * parsed, before first paint, so a stored `dark` never flashes light. `ThemeSync` then runs
 * it again from React: React's dev Strict Mode remount strips attributes it did not render
 * from `<html>`, and something has to follow the OS when the preference is `system`.
 */

export type ThemePreference = 'system' | 'light' | 'dark'

export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark']

/** Must match the literal inside `applyTheme`, which cannot import it. */
export const THEME_STORAGE_KEY = 'fphelp-theme'

/** Dispatched on `window` whenever the preference changes in this tab. */
export const THEME_CHANGE_EVENT = 'fphelp-theme-change'

/**
 * Reads the stored preference and applies it.
 *
 * **Self-contained on purpose: it is serialised with `toString()` into the inline script**,
 * so it must not reference anything outside its own body — no imports, no module constants,
 * no helpers. A reference that works here becomes a `ReferenceError` in the page's `<head>`,
 * which fails silently and leaves the system theme in place. `theme.test.ts` runs the
 * serialised form to catch exactly that.
 *
 * `try` because `localStorage` throws when storage is disabled; that falls back to `system`.
 */
export function applyTheme(): void {
  let preference = 'system'
  try {
    const stored = window.localStorage.getItem('fphelp-theme')
    if (stored === 'light' || stored === 'dark') preference = stored
  } catch {}
  const dark =
    preference === 'dark' ||
    (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
}

/** The inline `<head>` script. See `applyTheme` for why it must stay self-contained. */
export const THEME_SCRIPT = `(${applyTheme.toString()})()`

/**
 * `--background` per theme, for `<meta name="theme-color">`.
 *
 * The viewport export in the root layout declares the same two values against
 * `prefers-color-scheme`, which is right until someone overrides it; `ThemeSync` then points
 * both tags at the chosen theme, so the phone's status bar does not frame a dark page in
 * white.
 */
export const THEME_COLORS = { light: '#fbfbfc', dark: '#09090b' } as const

/** What the owner chose, from storage — so it is right regardless of who applied it last. */
export function readPreference(): ThemePreference {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function setPreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY)
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Storage disabled. `applyTheme` cannot read a choice back either, so the switch does
    // nothing — accepted, rather than keeping a second source of truth for a rare browser.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
}
