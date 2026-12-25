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
    const password = page.getByLabel('Password', { exact: true });
    const confirmation = page.getByLabel('Confirm password', { exact: true });
    const checks = page.locator('#requirements .met');
    await expect(page.getByText(/Do not use a school-issued email/)).toBeVisible();
    await expect(page.locator('#requirements b')).toHaveText(['×','×','×','×','×']);
    await password.fill('Example-password');
    await expect(checks).toHaveCount(4);
    await password.fill('Example-password1');
    await expect(checks).toHaveCount(5);
    await page.getByRole('button', { name: 'Show password', exact: true }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(confirmation).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await confirmation.fill('Example-password2');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await expect(page.locator('#match')).toHaveText('Passwords do not match.');
    await confirmation.fill('Example-password1');
    await password.fill('Example-password');
    await expect(checks).toHaveCount(4);
    await expect(page.locator('#match')).toHaveText('Passwords do not match.');
    await password.fill('Example-password1');
    await expect(page.locator('#match')).toHaveText('Passwords match.');
    await page.setViewportSize({ width: 1280, height: 900 });
    await inspect('matching');
    await page.getByRole('button', { name: 'Finish setup' }).click();
    await expect(page.getByText('Central', { exact: true })).toBeVisible();
    await inspect('home');
    await page.getByText('Sign out').click();
    await page.getByLabel('Personal email').fill('jordan@example.org');
    await expect(confirmation).toHaveCount(0);
    await expect(page.locator('#requirements')).toHaveCount(0);
    await password.fill('Example-password1');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await password.press('Enter');
    await expect(page.getByRole('heading', {name:'Chapters'})).toBeVisible();
    const code = await page.locator('code').innerText();
    await page.getByText('Sign out').click();
    await page.getByText('Join with a chapter code').click();
    await page.setViewportSize({ width: 320, height: 780 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.getByLabel('Chapter join code').fill(code);
    await page.getByLabel('Full name').fill('Maya');
    await page.getByLabel('Personal email').fill('maya@example.org');
    await password.fill('Pantry-Volunteer2');
    await confirmation.fill('Pantry-Volunteer2');
    await page.getByRole('button', { name: 'Show confirmation password' }).click();
    await expect(confirmation).toHaveAttribute('type', 'text');
    await expect(password).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Hide confirmation password' }).click();
    await inspect('member');
    await page.getByRole('button', { name: 'Join a chapter' }).click();
    await expect(page.getByText('Membership confirmed')).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await site.cleanup();
  }
});
