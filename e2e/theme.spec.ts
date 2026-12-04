import { expect, leagueUrl, test } from './support/test'

/**
 * The nav's light/dark switch.
 *
 * What only a browser can show: that the choice beats the OS, survives a full reload
 * (which is the inline `<head>` script's job, not React's), and that System hands control
 * back. `src/lib/theme.test.ts` covers the script's logic; this covers it being wired in.
 */

test.use({ colorScheme: 'light' })

const html = (page: import('@playwright/test').Page) => page.locator('html')

test('a chosen theme overrides the OS and survives a reload', async ({ ownerPage }) => {
  await ownerPage.goto(leagueUrl('/send'))
  await expect(html(ownerPage)).toHaveAttribute('data-theme', 'light')

  await ownerPage.getByRole('button', { name: 'Theme: System' }).click()
  await ownerPage.getByRole('button', { name: 'Dark' }).click()
  await expect(html(ownerPage)).toHaveAttribute('data-theme', 'dark')
  await expect(ownerPage.getByRole('button', { name: 'Theme: Dark' })).toBeVisible()

  // The real colour, not only the attribute: proves the tokens follow it.
  await expect(ownerPage.locator('body')).toHaveCSS('background-color', 'rgb(9, 9, 11)')

  await ownerPage.reload()
  await expect(html(ownerPage)).toHaveAttribute('data-theme', 'dark')

  await ownerPage.getByRole('button', { name: 'Theme: Dark' }).click()
  await ownerPage.getByRole('button', { name: 'System' }).click()
  await expect(html(ownerPage)).toHaveAttribute('data-theme', 'light')
})

test('System follows the OS as it changes', async ({ ownerPage }) => {
  await ownerPage.goto(leagueUrl('/send'))
  await ownerPage.emulateMedia({ colorScheme: 'dark' })
  await expect(html(ownerPage)).toHaveAttribute('data-theme', 'dark')
})
