import { expect, test } from '@playwright/test';

test('renders app shell with Vietnamese title', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Kho Nhà');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Kho Nhà' }),
  ).toBeVisible();
  await expect(page.getByRole('navigation')).toBeVisible();
});

test('exposes safe-area viewport coverage', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content',
    /viewport-fit=cover/,
  );
});
