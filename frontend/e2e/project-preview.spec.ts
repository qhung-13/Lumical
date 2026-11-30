import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const id = '33333333-3333-4333-8333-333333333333';
const project = { id, title: 'Calendar for Linh', year: 2028, recipientName: 'Linh', status: 'ARCHIVED', version: 7, stylePresetId: 'classic',
  baseline: { name: { vi: 'Mẫu', en: 'Design' }, layout: { version: 1, type: 'COLLAGE', monthCount: 12, maxImagesPerMonth: 4 } },
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
const preview = { projectVersion: 7, project,
  months: Array.from({ length: 12 }, (_, index) => ({ monthNumber: index + 1, caption: index === 0 ? 'A saved note' : null,
    images: index === 0 ? [{ assetId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', altText: 'Family by the sea', crop: null,
      contentPath: '/api/v1/media/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/content' }] : [] })),
  specialDates: [{ id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', date: '2028-02-29', title: 'Birthday', note: 'A saved date' }],
  readiness: { previewReady: true, arReady: false, finalizationContentReady: false, orderReady: false, issues: { preview: [], ar: ['AR_SETUP_REQUIRED'],
    order: ['CALENDAR_IMAGE_REQUIRED', 'AR_REQUIREMENTS_INCOMPLETE', 'PROJECT_REVIEW_REQUIRED'] } } };

async function openPreview(page: Page) {
  await page.route('**/api/v1/auth/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: {
    authenticated: true, principal: { id: '44444444-4444-4444-8444-444444444444', email: 'owner@example.test', role: 'USER', accountStatus: 'ACTIVE' }, csrfToken: 'c'.repeat(64) } }) }));
  await page.route(`**/api/v1/projects/${id}/preview`, route => route.fulfill({ status: 200, headers: { ETag: '"7"', 'Cache-Control': 'private, no-store' },
    contentType: 'application/json', body: JSON.stringify({ data: preview }) }));
  await page.route('**/api/v1/media/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/content', route => route.fulfill({ status: 200,
    contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=', 'base64') }));
  await page.goto(`/projects/${id}/preview`);
}

for (const layout of ['PHOTO_FOCUS', 'COLLAGE'] as const) {
  test(`saved primary photo visibly center-crops in the ${layout} slot`, async ({ page }) => {
    await page.goto('/foundation/public');
    const source = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 240; canvas.height = 160;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#ff0000'; context.fillRect(0, 0, 240, 160);
      context.fillStyle = '#00ff00'; context.fillRect(0, 0, 240, 15); context.fillRect(0, 145, 240, 15);
      context.fillStyle = '#0000ff'; context.fillRect(0, 0, 30, 160); context.fillRect(210, 0, 30, 160);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await page.route('**/api/v1/auth/session', route => route.fulfill({ json: { data: {
      authenticated: true, principal: { id: '44444444-4444-4444-8444-444444444444', email: 'owner@example.test', role: 'USER', accountStatus: 'ACTIVE' }, csrfToken: 'c'.repeat(64),
    } } }));
    await page.route(`**/api/v1/projects/${id}/preview`, route => route.fulfill({ json: { data: {
      ...preview, project: { ...project, baseline: { ...project.baseline, layout: { ...project.baseline.layout, type: layout } } },
    } } }));
    await page.route('**/api/v1/media/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/content', route =>
      route.fulfill({ contentType: 'image/png', body: Buffer.from(source, 'base64') }));
    await page.setViewportSize({ width: 760, height: 800 });
    await page.goto(`/projects/${id}/preview`);
    const photo = page.getByRole('img', { name: 'Family by the sea' });
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(240);
    const box = (await photo.boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(layout === 'PHOTO_FOCUS' ? 2 : 1, 2);
    const capture = (await photo.screenshot()).toString('base64');
    const top = await page.evaluate(async (image) => {
      const png = new Blob([Uint8Array.from(atob(image), char => char.charCodeAt(0))], { type: 'image/png' });
      const bitmap = await createImageBitmap(png);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width; canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      return [...context.getImageData(Math.floor(bitmap.width / 2), 3, 1, 1).data];
    }, capture);
    expect(top).toEqual(layout === 'PHOTO_FOCUS' ? [255, 0, 0, 255] : [0, 255, 0, 255]);
  });
}

test('saved preview shows one archived revision, honest readiness and a readable ordered alternative', async ({ page }) => {
  await openPreview(page);
  await expect(page.getByText('Saved revision 7')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(12);
  await expect(page.getByAltText('Family by the sea')).toBeVisible();
  await expect(page.getByRole('article', { name: 'February 2028' })).toContainText('Birthday');
  await expect(page.getByText('AR content has not been set up')).toBeVisible();
  await expect(page.getByText(/do not confirm finalization or checkout eligibility/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'I reviewed saved revision 7' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Continue to Finalization' })).toBeDisabled();
  await page.getByText('Readable calendar list').click();
  await expect(page.locator('details[open] ol > li')).toHaveCount(12);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('a Preview VERSION_CONFLICT offers refresh and requires review of the refreshed revision', async ({ page }) => {
  await page.route('**/api/v1/auth/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: {
    authenticated: true, principal: { id: '44444444-4444-4444-8444-444444444444', email: 'owner@example.test', role: 'USER', accountStatus: 'ACTIVE' }, csrfToken: 'c'.repeat(64) } }) }));
  let calls = 0;
  await page.route(`**/api/v1/projects/${id}/preview`, route => {
    calls += 1;
    if (calls === 1) return route.fulfill({ status: 412, contentType: 'application/json', body: JSON.stringify({ error: { code: 'VERSION_CONFLICT', currentVersion: 8 } }) });
    const refreshed = { ...preview, projectVersion: 8, project: { ...project, status: 'WORKING', version: 8 } };
    return route.fulfill({ status: 200, headers: { ETag: '"8"', 'Cache-Control': 'private, no-store' }, contentType: 'application/json', body: JSON.stringify({ data: refreshed }) });
  });
  const finalizationPosts: string[] = [];
  page.on('request', request => { if (request.method() === 'POST' && request.url().includes('/finalizations')) finalizationPosts.push(request.url()); });
  await page.goto(`/projects/${id}/preview`);
  await expect(page.getByText(/Project changed while this Preview was open/i)).toBeVisible();
  await page.getByRole('button', { name: 'Refresh saved Preview' }).click();
  await expect(page.getByText('Saved revision 8', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'I reviewed saved revision 8' })).toBeVisible();
  expect(finalizationPosts).toEqual([]);
});

test('handoff requires backend content readiness and current revision acknowledgement', async ({ page }) => {
  const workingReady = { ...preview, project: { ...project, status: 'WORKING' }, readiness: {
    ...preview.readiness, finalizationContentReady: true, orderReady: false,
    issues: { ...preview.readiness.issues, order: ['PROJECT_REVIEW_REQUIRED'] },
  } };
  await page.route('**/api/v1/auth/session', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: {
    authenticated: true, principal: { id: '44444444-4444-4444-8444-444444444444', email: 'owner@example.test', role: 'USER', accountStatus: 'ACTIVE' }, csrfToken: 'c'.repeat(64) } }) }));
  await page.route(`**/api/v1/projects/${id}/preview`, route => route.fulfill({ status: 200, headers: { ETag: '"7"', 'Cache-Control': 'private, no-store' },
    contentType: 'application/json', body: JSON.stringify({ data: workingReady }) }));
  await page.goto(`/projects/${id}/preview`);
  const handoff = page.getByRole('button', { name: 'Continue to Finalization' });
  await expect(handoff).toBeDisabled();
  await page.getByRole('button', { name: 'I reviewed saved revision 7' }).click();
  await expect(handoff).toBeEnabled();
  await handoff.click();
  await expect(page).toHaveURL(`/projects/${id}/finalize?reviewedProjectVersion=7`);
});

test('preview month controls remain usable at compact width and 200% text zoom', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPreview(page);
  await page.getByRole('button', { name: 'Selected month' }).click();
  await page.getByRole('button', { name: 'February' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('article', { name: 'February 2028' })).toContainText('Birthday');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await expect(page.getByRole('button', { name: 'Whole year' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

for (const status of [401, 403, 404, 412, 503]) {
  test(`background Preview failure ${status} protects the snapshot and handoff until recovery`, async ({ page }) => {
    const workingReady = { ...preview, project: { ...project, status: 'WORKING' }, readiness: {
      previewReady: true, arReady: true, finalizationContentReady: true, orderReady: false,
      issues: { preview: [], ar: [], order: ['PROJECT_REVIEW_REQUIRED'] },
    } };
    let responseStatus = 200;
    let token = 'c'.repeat(64);
    const session = (authenticated = true) => ({ data: authenticated ? {
      authenticated: true, principal: { id: '44444444-4444-4444-8444-444444444444', email: 'owner@example.test', role: 'USER', accountStatus: 'ACTIVE' },
      csrfToken: token,
    } : { authenticated: false } });
    await page.route('**/api/v1/auth/session', route => route.fulfill({ json: session(responseStatus !== 401) }));
    await page.route(`**/api/v1/projects/${id}/preview`, route => route.fulfill({
      status: responseStatus,
      json: responseStatus === 200 ? { data: workingReady } : { error: { code: responseStatus === 412 ? 'VERSION_CONFLICT' : 'NOT_FOUND' } },
    }));
    await page.goto(`/projects/${id}/preview`);
    const title = page.getByRole('heading', { name: project.title });
    const review = page.getByRole('button', { name: 'I reviewed saved revision 7' });
    const handoff = page.getByRole('button', { name: 'Continue to Finalization' });
    await review.click();
    await expect(handoff).toBeEnabled();
    responseStatus = status;
    await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
    if (status === 503) {
      await expect(page.getByText(/This is the last loaded Preview/)).toBeVisible();
      await expect(title).toBeVisible();
      await expect(review).toBeDisabled();
      await expect(handoff).toBeDisabled();
    } else {
      await expect(title).toHaveCount(0);
      await expect(handoff).toHaveCount(0);
    }
    responseStatus = 200;
    if (status === 401) {
      token = 'd'.repeat(64);
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    } else {
      await page.getByRole('button', { name: status === 412 ? 'Refresh saved Preview' : 'Try again', exact: true }).click();
    }
    await expect(review).toBeEnabled();
    if (status === 503) await expect(handoff).toBeEnabled();
    else {
      await expect(handoff).toBeDisabled();
      await review.click();
    }
    await handoff.click();
    await expect(page).toHaveURL(`/projects/${id}/finalize?reviewedProjectVersion=7`);
  });
}
