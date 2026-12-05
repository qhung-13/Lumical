import { expect, test, type Page } from '@playwright/test';

const projectId = '33333333-3333-4333-8333-333333333333';
const versionId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const owner = { id: '44444444-4444-4444-8444-444444444444', email: 'owner@example.test', role: 'USER', accountStatus: 'ACTIVE' };
const project = { id: projectId, title: 'Calendar for Linh', year: 2028, recipientName: 'Linh', status: 'WORKING', version: 9, stylePresetId: 'classic',
  baseline: { name: { vi: 'Mẫu', en: 'Design' }, layout: { version: 1, type: 'COLLAGE', monthCount: 12, maxImagesPerMonth: 4 } },
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
const preview = { projectVersion: 9, project, months: Array.from({ length: 12 }, (_, index) => ({ monthNumber: index + 1, caption: null, images: [] })), specialDates: [],
  readiness: { previewReady: true, arReady: true, finalizationContentReady: true, orderReady: false, issues: { preview: [], ar: [], order: [] } } };
const receipt = { versionId, projectId, versionNumber: 1, sourceProjectRevision: 9, reviewedProjectVersion: 9, createdAt: '2026-12-03T12:00:00.000Z' };
const versionDetail = { ...receipt, snapshotFormatVersion: 1, title: project.title, year: project.year, recipientName: project.recipientName,
  template: { revisionId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', revisionNumber: 3, name: { vi: 'Mẫu', en: 'Design' }, layout: { version: 1, type: 'COLLAGE', monthCount: 12, maxImagesPerMonth: 4 }, style: { version: 1, type: 'CLASSIC' }, presetId: 'classic' },
  months: preview.months, specialDates: [], ar: { monthNumber: 1,
    target: { targetId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', artifactPath: `/api/v1/projects/${projectId}/versions/${versionId}/ar/targets/cccccccc-cccc-4ccc-8ccc-cccccccccccc/artifact` },
    reveal: { referenceId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', mediaCategory: 'IMAGE', contentPath: `/api/v1/projects/${projectId}/versions/${versionId}/media/dddddddd-dddd-4ddd-8ddd-dddddddddddd/content`, readableText: 'A happy day' } } };

async function mockOwnerProject(page: Page) {
  await page.route('**/api/v1/auth/session', route => route.fulfill({ json: { data: { authenticated: true, principal: owner, csrfToken: 'c'.repeat(64) } } }));
  await page.route(`**/api/v1/projects/${projectId}/preview`, route => route.fulfill({ status: 200, headers: { ETag: '"9"', 'Cache-Control': 'private, no-store' }, json: { data: preview } }));
}

async function acknowledgePreview(page: Page) {
  await page.goto(`/projects/${projectId}/preview`);
  await page.getByRole('button', { name: 'I reviewed saved revision 9' }).click();
  await expect(page.getByRole('button', { name: 'Continue to Finalization' })).toBeEnabled();
}

test('zero-date Finalization is explicit and lost-response retry reuses the same idempotent intent', async ({ page }) => {
  await mockOwnerProject(page);
  let attempts = 0;
  const requests: { key: string | undefined; ifMatch: string | undefined; origin: string | undefined; body: unknown }[] = [];
  const sideEffectRequests: string[] = [];
  page.on('request', request => {
    if (/\/(orders|payments|grants)(\/|\?|$)/i.test(new URL(request.url()).pathname)) sideEffectRequests.push(request.url());
  });
  await page.route(`**/api/v1/projects/${projectId}/finalizations`, async route => {
    attempts += 1;
    requests.push({ key: route.request().headers()['idempotency-key'], ifMatch: route.request().headers()['if-match'], origin: route.request().headers().origin, body: route.request().postDataJSON() });
    if (attempts === 1) return route.abort('connectionreset');
    return route.fulfill({ status: 201, headers: { 'Cache-Control': 'private, no-store' }, json: { data: receipt } });
  });
  await acknowledgePreview(page);
  await page.goto(`/projects/${projectId}/finalize?reviewedProjectVersion=9`);
  await expect(page.getByText('Saved Project revision 9', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Finalize this revision' })).toBeEnabled();
  await page.getByRole('button', { name: 'Finalize this revision' }).click();
  await expect(page.getByRole('dialog', { name: 'Create this saved version?' })).toBeVisible();
  expect(attempts).toBe(0);
  await page.getByRole('dialog').getByRole('button', { name: 'Create version' }).click();
  await expect(page.getByRole('button', { name: 'Retry the same request' })).toBeVisible();
  const firstIntentKey = requests[0].key;
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter(key => key.includes('cr-s05:intent')))).toHaveLength(1);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Retry the same request' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry the same request' }).click();
  await expect(page.getByRole('heading', { name: 'A durable version was created.' })).toBeVisible();
  expect(attempts).toBe(2);
  expect(requests[0]).toEqual(requests[1]);
  expect(requests[1].key).toBe(firstIntentKey);
  expect(requests[0].body).toEqual({ reviewedProjectVersion: 9 });
  expect(requests[0].ifMatch).toBe('"9"');
  expect(requests[0].origin).toBe(new URL(page.url()).origin);
  expect(requests[0].key).toMatch(/^[0-9a-f-]{36}$/i);
  expect(sideEffectRequests).toEqual([]);
  await page.getByRole('link', { name: 'View saved versions' }).click();
  await expect(page).toHaveURL(`/projects/${projectId}/versions`);
});

test('owner can open the paged version list and read-only version detail, then return to the Working Project', async ({ page }) => {
  await mockOwnerProject(page);
  const secondReceipt = { ...receipt, versionId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', versionNumber: 2, sourceProjectRevision: 8, reviewedProjectVersion: 8 };
  await page.route(`**/api/v1/projects/${projectId}/versions?*`, route => {
    const cursor = new URL(route.request().url()).searchParams.get('cursor');
    return route.fulfill({ json: cursor
      ? { data: [secondReceipt], meta: { nextCursor: null, hasMore: false } }
      : { data: [receipt], meta: { nextCursor: 'cursor-next', hasMore: true } } });
  });
  await page.route(`**/api/v1/projects/${projectId}/versions/${versionId}`, route => route.fulfill({ json: { data: versionDetail } }));
  await page.goto(`/projects/${projectId}/versions`);
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(page.getByRole('link', { name: /Version 2/ })).toBeVisible();
  await page.getByRole('link', { name: /Version 1/ }).click();
  await expect(page).toHaveURL(`/projects/${projectId}/versions/${versionId}`);
  await expect(page.getByRole('heading', { name: project.title })).toBeVisible();
  await expect(page.getByText('No Special Dates in this version.')).toBeVisible();
  await page.getByRole('link', { name: 'Working Project' }).click();
  await expect(page).toHaveURL(`/projects/${projectId}`);
});

test('Finalization confirmation works in VI dark mode by keyboard at 320px', async ({ page }) => {
  await mockOwnerProject(page);
  await page.route(`**/api/v1/projects/${projectId}/finalizations`, route => route.fulfill({ status: 201, json: { data: receipt } }));
  await page.setViewportSize({ width: 320, height: 760 });
  await acknowledgePreview(page);
  await page.goto(`/projects/${projectId}/finalize?reviewedProjectVersion=9`);
  await page.getByRole('button', { name: /Menu/i }).click();
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByLabel('Language').selectOption('vi');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const finalize = page.getByRole('button', { name: 'Xác nhận hoàn tất phiên bản này' });
  await finalize.focus(); await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Tạo bản lưu này?' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Hủy' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Tạo phiên bản' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Đã tạo phiên bản bền vững.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('direct Finalization URL without Preview acknowledgement is blocked', async ({ page }) => {
  await mockOwnerProject(page);
  let attempts = 0;
  await page.route(`**/api/v1/projects/${projectId}/finalizations`, route => { attempts += 1; return route.fulfill({ status: 201, json: { data: receipt } }); });
  await page.goto(`/projects/${projectId}/finalize?reviewedProjectVersion=9`);
  await expect(page.getByRole('button', { name: 'Finalize this revision' })).toBeDisabled();
  await expect(page.getByText(/Review and confirm this exact saved revision in Preview/i)).toBeVisible();
  expect(attempts).toBe(0);
});
