import { test, expect } from '@playwright/test'

for (const viewport of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
  test(`editorial workbench at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/dashboard')
    await expect(page.getByRole('heading', { name: 'Good ideas. Better stories.' })).toBeVisible()
    await expect(page.locator('nav a[aria-current="page"]:visible')).toHaveCount(1)
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
    await page.getByRole('button', { name: /Share a project update/ }).click()
    await page.getByLabel('Project or update title').fill('My Linux homelab')
    await page.getByLabel('Notes and evidence').fill('Set up a spare Android phone as a private server.')
    await page.getByRole('button', { name: 'Create starter draft' }).click()
    await expect(page.getByLabel('Caption')).toHaveValue(/spare Android phone/)
    await page.getByRole('button', { name: 'Save draft', exact: true }).last().click()
    await expect(page.getByRole('button', { name: /My Linux homelab/ })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: /My Linux homelab/ })).toBeVisible()
    await page.goto('/ideas')
    await page.getByLabel('Video topic').fill('Linux homelab basics')
    await page.getByLabel('Audience').fill('students')
    await page.getByRole('button', { name: 'Try starter template' }).click()
    await expect(page.getByText('Starter template · not AI')).toBeVisible()
    await expect(page.locator('.idea-titles li')).toHaveCount(3)
    await expect(page.getByText('#Linux', { exact: true })).toBeVisible()
    await page.route('**/api/generate-ideas', route => route.fulfill({ json: { mode: 'ai', titles: ['Title one', 'Title two', 'Title three'], description: 'A test description', hashtags: ['#Linux'] } }))
    await page.getByRole('button', { name: 'Generate with Gemini' }).click()
    await expect(page.getByText('Gemini draft')).toBeVisible()
    await expect(page.getByText('Title one')).toBeVisible()
    for (const path of ['/dashboard','/discover','/create','/ideas','/drafts','/settings']) {
      await page.goto(path)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
  })
}
