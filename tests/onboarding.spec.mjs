import { test, expect } from '@playwright/test';
import { fixture } from './fixture.mjs';

test.use({ channel: process.env.BROWSER_CHANNEL || 'chrome' });

test('set up and sign back in across screen sizes', async ({ page }, info) => {
  const site = await fixture();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  async function inspect(name) {
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.screenshot({ path: info.outputPath(name + '.png'), fullPage: true });
  }
  try {
    await page.goto(site.url);
    await inspect('desktop');
    await page.setViewportSize({ width: 375, height: 820 });
    await inspect('mobile');
    await page.getByLabel('Setup key').fill('invalid');
    await page.getByLabel('Organization name').fill('North County Food Pantry');
    await page.getByLabel('First chapter').fill('Central');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('First chapter')).toHaveValue('Central');
    await page.getByLabel('Setup key').fill(site.key);
    await page.getByRole('button', { name: 'Continue' }).click();
    await inspect('operator');
    await page.getByLabel('Full name').fill('Jordan');
    await page.getByLabel('Personal email').fill('jordan@example.org');
    await page.getByLabel('Password').fill('example-password');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await expect(page.getByText('Central', { exact: true })).toBeVisible();
    await inspect('home');
    await page.getByText('Sign out').click();
    await page.getByLabel('Personal email').fill('jordan@example.org');
    await page.getByLabel('Password').fill('example-password');
    await page.getByLabel('Password').press('Enter');
    await expect(page.getByRole('heading', {name:'Chapters'})).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await site.cleanup();
  }
});
