const { test, expect } = require('@playwright/test');

test('V5 discovery, diagnostic and searchable lesson links', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Read Architect Academy V5' }).click();
  await expect(page.getByRole('heading', { name: 'System design and technical architecture' })).toBeVisible();
  await page.getByRole('link', { name: 'Start the reading path' }).click();
  await expect(page.locator('.session-list > li')).toHaveCount(6);
  const diagnostic = page.locator('#diagnostic-timeout');
  const answer = diagnostic.locator('details');
  await expect(answer).not.toHaveAttribute('open', '');
  await answer.locator('summary').click();
  await expect(answer.getByRole('link', { name: /new key/ })).toBeVisible();
  await page.getByRole('link', { name: 'Lessons', exact: true }).click();
  await page.getByLabel('Search lessons and sections').fill('stale fill after deletion');
  const result = page.locator('#search-results a[href="caching.html#invalidation-race"]');
  await expect(result).toBeVisible();
  await result.click();
  await expect(page).toHaveURL(/caching\.html#invalidation-race$/);
});

test('V5 preserves implementation tabs and supports diagram reading on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const [slug, section] of [
    ['', '.hero'], ['api-design.html#implementation', '#reading-notes'],
    ['architecture-practice.html#modernization', '#modernization'], ['workbook.html#leader-majority', '#leader-majority'],
  ]) {
    await page.goto('/v5/' + slug);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator(section).locator('.study-figure')).toBeVisible();
  }
  await page.goto('/v5/api-design.html#implementation');
  await expect(page.locator('#spring')).toBeVisible();
  await page.locator('[data-tab="aws"]').click();
  await expect(page.locator('#aws')).toBeVisible();
  await expect(page.locator('#spring')).toBeHidden();
});

test('V5 print edition retains the reading path and moves answers to keys', async ({ page }) => {
  await page.goto('/v5/book.html');
  await expect(page.locator('.book-contents ol a')).toHaveCount(30);
  await expect(page.getByRole('link', { name: 'Download the A4 PDF' })).toHaveAttribute('href', 'architect-academy-v5.pdf');
  await expect(page.locator('.book-contents a[href="#topic-index"]')).toBeVisible();
  await expect(page.locator('#topic-index li', { hasText: 'Idempotency' }).first()
    .locator('a[href="#index--reliability"]')).toBeVisible();
  await expect(page.locator('#chapter-start .answer-key')).toBeHidden();
  await expect(page.locator('#start--sessions a[href="#workbook--url-starter"]')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('html')).toHaveCSS('print-color-adjust', 'exact');
  await expect(page.locator('.book-contents')).toHaveCSS('background-color', 'rgb(237, 245, 241)');
  await expect(page.locator('.book-contents a').first()).toHaveCSS('color', 'rgb(23, 76, 117)');
  await expect(page.locator('#start--sessions')).toBeVisible();
  await expect(page.locator('#chapter-start .screen-answer').first()).toBeHidden();
  await expect(page.locator('#start--answer-1')).toBeVisible();
  await expect(page.locator('#workbook--mock-files .answer-ref')).toHaveAttribute('href', '#workbook--answer-3');
  await expect(page.locator('#chapter-cheat-sheets .sheet')).toHaveCount(9);

  await page.goto('/v5/sheet-release.html');
  await expect(page.locator('.sheet-example')).toBeVisible();
  await expect(page.locator('.sheet-blank')).toBeVisible();
  const pdf = await page.pdf({ path: 'test-results/v5-lean-release.pdf', preferCSSPageSize: true });
  expect((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length).toBe(1);

  await page.goto('/v5/workbook.html');
  await expect(page.locator('#mock-files .screen-followup')).toBeHidden();
  await expect(page.locator('#mock-files .answer-ref')).toBeVisible();
  await expect(page.locator('#java-lld .study-figure')).toHaveCSS('background-color', 'rgb(237, 245, 241)');
  await page.pdf({ path: 'test-results/v5-workbook.pdf', preferCSSPageSize: true });
});

test.describe('V5 without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('chapters and answer disclosures remain readable', async ({ page }) => {
    await page.goto('/v5/workbook.html');
    await expect(page.locator('#java-lld .study-figure')).toBeVisible();
    const answer = page.locator('#java-lld .screen-answer');
    await answer.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(answer).toHaveAttribute('open', '');
    await expect(answer.locator('div')).toContainText('conditional write');
  });
});
