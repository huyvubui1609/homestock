import { expect, test } from '@playwright/test';

test('renders app shell with Vietnamese title', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Kho Nhà');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Kho Nhà' }),
  ).toBeVisible();
  await expect(page.getByRole('navigation')).toBeVisible();
});

test('exposes install metadata and safe-area viewport coverage', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content',
    /viewport-fit=cover/,
  );

  const manifestLink = page.locator('link[rel="manifest"]');
  await expect(manifestLink).toHaveCount(1);
  const href = await manifestLink.getAttribute('href');
  expect(href).toBeTruthy();

  if (href) {
    const manifestResponse = await page.request.get(href);
    expect(manifestResponse.ok()).toBe(true);
    const manifest = (await manifestResponse.json()) as {
      display?: string;
      start_url?: string;
    };
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
  }
});
