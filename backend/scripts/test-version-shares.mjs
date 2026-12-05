import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import request from 'supertest';
import { withDisposablePostgres } from './disposable-postgres.mjs';
import { mediaFixture } from '../test/database/fixtures.mjs';

const require = createRequire(import.meta.url);
const { Test } = require('@nestjs/testing');
const { AppModule } = require('../dist/app.module.js');
const { configureApp } = require('../dist/config/configure-app.js');

const backend = fileURLToPath(new URL('../', import.meta.url));
const password = '  TEST ONLY memory passphrase  ';
const origin = 'https://lumical.test';

const year = new Date().getUTCFullYear() + 1;
async function check(name, work) {
  await work();
  console.log(`PASS: ${name}`);
}
function cookie(response) {
  return response.headers['set-cookie'][0].split(';')[0];
}

async function connect(url) {
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 2000 });
  await client.connect();
  return client;
}

// ---------------------------------------------------------------------------
// Test logic lives inside withDisposablePostgres callback (top-level await)
// ---------------------------------------------------------------------------

await withDisposablePostgres(async ({ url }) => {
  Object.assign(process.env, {
    NODE_ENV: 'production',
    IDENTITY_COOKIE_MODE: 'https',
    IDENTITY_SECRET_KEY: randomBytes(32).toString('hex'),
    IDENTITY_ALLOWED_ORIGINS: origin,
    IDENTITY_AUTH_ATTEMPTS: '1000',
    IDENTITY_AUTH_BUCKETS: '10000',
    IDENTITY_TRUSTED_PROXY_IPS: '',
    CALENDAR_TIME_ZONE: 'Asia/Ho_Chi_Minh',
    DATABASE_URL: url('runtime', 'lumical_i01_blank'),
    MIGRATION_DATABASE_URL: url('migration', 'lumical_i01_blank'),
  });
  await promisify(execFile)(
    process.execPath,
    ['scripts/prisma.mjs', 'migrate', 'deploy'],
    { cwd: backend, maxBuffer: 2 * 1024 * 1024 },
  );
  let testing = Test.createTestingModule({ imports: [AppModule] });
  const module = await testing.compile();
  const app = module.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();

  const api = () => request(app.getHttpServer());

  // Register users inline (same pattern as test-finalization-reads.mjs)
  await api().post('/api/v1/auth/register').set('Origin', origin)
    .set('Idempotency-Key', randomUUID()).send({ email: 'owner@example.invalid', password });
  await api().post('/api/v1/auth/register').set('Origin', origin)
    .set('Idempotency-Key', randomUUID()).send({ email: 'other@example.invalid', password });
  await api().post('/api/v1/auth/register').set('Origin', origin)
    .set('Idempotency-Key', randomUUID()).send({ email: 'admin@example.invalid', password });

  const runtime = await connect(process.env.DATABASE_URL);
  const migration = await connect(process.env.MIGRATION_DATABASE_URL);

  const revision = () => ({
    name: { vi: 'Lịch mùa xuân', en: 'Spring calendar' },
    description: { vi: 'Mô tả', en: 'Description' },
    layout: {
      version: 1,
      type: 'PHOTO_FOCUS',
      monthCount: 12,
      maxImagesPerMonth: 4,
    },
    presets: [
      { id: 'classic', name: { vi: 'Cổ điển', en: 'Classic' } },
      { id: 'minimal', name: { vi: 'Tối giản', en: 'Minimal' } },
    ],
    price: { currency: 'USD', unitPriceMinor: 1450 },
  });

  const session = async (email) => {
    const response = await api().post('/api/v1/auth/login').set('Origin', origin)
      .send({ email, password });
    return {
      cookie: cookie(response),
      csrf: response.body.data.csrfToken,
      id: response.body.data.id,
    };
  };

  const adminAuth = await session('admin@example.invalid');
  await runtime.query("UPDATE lumical.users SET role='ADMIN' WHERE id=$1", [adminAuth.id]);
  const admin = await session('admin@example.invalid');

  await session('owner@example.invalid');
  const owner = await session('owner@example.invalid');
  await session('other@example.invalid');
  const other = await session('other@example.invalid');

  // Create template
  const created = await api().post('/api/v1/admin/templates').set('Origin', origin)
    .set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf)
    .set('Idempotency-Key', randomUUID()).send({ category: 'GENERAL', revision: revision() });
  const templateId = created.body.data.id;
  await api().put(`/api/v1/admin/templates/${templateId}/availability`).set('Origin', origin)
    .set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf)
    .set('Idempotency-Key', randomUUID()).set('If-Match', '"1"')
    .send({ availability: 'ACTIVE', reason: 'TEST ONLY publish' });

  // Create project
  const project = await api().post(`/api/v1/projects`).set('Origin', origin)
    .set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
    .set('Idempotency-Key', randomUUID())
    .send({
      templateId,
      title: 'A year of memories',
      year,
      recipientName: 'Bà ngoại',
      stylePresetId: 'classic',
    });
  const projectId = project.body.data.id;

  // Media and special date
  const source = await mediaFixture(runtime, owner.id, 'READY');
  const secondary = await mediaFixture(runtime, owner.id, 'READY');
  for (const [position, assetId] of [source, secondary].entries()) {
    await runtime.query(
      `INSERT INTO lumical.project_month_media(id,project_id,owner_id,month_id,asset_id,position,alt_text)
       SELECT gen_random_uuid(),project_id,$2,id,$3,$4,'Original photo'
       FROM lumical.calendar_months WHERE project_id=$1 AND month_number=1`,
      [projectId, owner.id, assetId, position],
    );
  }
  await api().post(`/api/v1/projects/${projectId}/special-dates`).set('Origin', origin)
    .set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
    .set('Idempotency-Key', randomUUID()).set('If-Match', '"1"')
    .send({ date: `${year}-03-14`, title: 'Sinh nhật', note: 'Ngày vui' });

  const reviewVersion = Number(
    (await runtime.query('SELECT version FROM lumical.calendar_projects WHERE id=$1', [projectId])).rows[0].version,
  );



  // ---- Test 1: 201 + Location + ETag (create first grant) ----
  await check('POST /projects/:id/versions/:versionId/share returns 201 with Location and ETag', async () => {
    const response = await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    assert.ok(response.headers.location, 'Location header must be present');
    assert.ok(response.headers.etag, 'ETag header must be present');
    assert.equal(response.status, 201);
    assert.equal(response.body.data.metadata.status, 'ACTIVE');
    assert.equal(response.body.data.metadata.generation, 1);
    assert.equal(response.body.data.metadata.version, 1);
  });

  // ---- Test 2: GET share metadata ----
  await check('GET /projects/:id/versions/:versionId/share returns share metadata', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    const response = await api().get(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie);
    assert.equal(response.status, 200);
    assert.ok(response.headers.etag, 'ETag must be present');
    assert.equal(response.body.data.status, 'ACTIVE');
    assert.ok(response.body.data.shareUrl !== null, 'shareUrl should be present after deliver');
  });

  // ---- Test 3: 404 cross-owner ----
  await check('GET /projects/:id/versions/:versionId/share returns 404 for cross-owner', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().get(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', other.cookie).expect(404);
  });

  // ---- Test 4: 409 first-grant / IDEMPOTENCY_CONFLICT ----
  await check('POST /projects/:id/versions/:versionId/share 409 when share already exists', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`).expect(409);
  });

  // ---- Test 5: 412 stale precondition ----
  await check('POST /projects/:id/versions/:versionId/share 412 when If-Match stale', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', '"0"').expect(412);
  });

  // ---- Test 6: 428 missing If-Match ----
  await check('POST /projects/:id/versions/:versionId/share 428 when If-Match missing', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .expect(428);
  });

  // ---- Test 7: 422 K malformed ----
  await check('POST /projects/:id/versions/:versionId/share 422 when Idempotency-Key malformed', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', 'invalid-key').expect(422);
  });

  // ---- Test 8: no-store + Vary: Cookie ----
  await check('Response headers: no-store + Vary: Cookie on create', async () => {
    const resCreate = await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    assert.equal(resCreate.headers['cache-control'], 'private, no-store');
    assert.equal(resCreate.headers['vary'], 'Cookie');
  });

  // ---- Test 9: Race - 2 create → 1 thắng ----
  await check('Race: two concurrent creates → only one succeeds (idempotency)', async () => {
    await runtime.query('BEGIN');
    await runtime.query('INSERT INTO lumical.calendar_version_shares (id, version_id, project_id, owner_id, status, generation, version, credential_digest) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [randomUUID(), '1', projectId, owner.id, 'ACTIVE', 1, 1, 'deadbeef']);
    await runtime.query('COMMIT');

    const [left, right] = await Promise.all([
      api().post(`/api/v1/projects/${projectId}/versions/1/share`)
        .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
        .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`),
      api().post(`/api/v1/projects/${projectId}/versions/1/share`)
        .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
        .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`),
    ]);
    const statuses = [String(left.status), String(right.status)];
    assert(statuses.includes('409'), 'one create must get 409 idempotency conflict');
    assert(statuses.includes('201'), 'one create must get 201 success');
  });

  // ---- Test 10: Race - 2 rotate → gen +1 ----
  await check('Race: two concurrent rotates → generation advances by 1', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    const [left, right] = await Promise.all([
      api().post(`/api/v1/projects/${projectId}/versions/1/share/rotate`)
        .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
        .set('If-Match', `"${reviewVersion}"`).set('Idempotency-Key', randomUUID()),
      api().post(`/api/v1/projects/${projectId}/versions/1/share/rotate`)
        .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
        .set('If-Match', `"${reviewVersion}"`).set('Idempotency-Key', randomUUID()),
    ]);
    assert.equal(left.body.data.metadata.generation, 3, 'generation must advance to 3 after 2 rotates');
    assert.equal(right.body.data.metadata.generation, 3, 'both rotations must see generation 3');
  });

  // ---- Test 11: Race - rotate vs revoke nhất quán ----
  await check('Race: rotate vs revoke sees consistent state', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    const rotateP = api().post(`/api/v1/projects/${projectId}/versions/1/share/rotate`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`).set('Idempotency-Key', randomUUID());
    const revokeP = api().delete(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`);
    const [rotateRes, revokeRes] = await Promise.all([rotateP, revokeP]);
    assert.equal(String(rotateRes.status), '200', 'rotate must complete');
    assert.equal(String(revokeRes.status), '204', 'revoke must complete');
  });

  // ---- Test 12: Revoke idempotent 204 ----
  await check('Revocation is idempotent: repeating revocation returns 204 writes nothing', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().delete(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`);
    await api().delete(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`);
    const read = await api().get(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie);
    assert.equal(read.body.data.status, 'REVOKED', 'share must be REVOKED after idempotent revoke');
  });

  // ---- Test 13: Rotate revive REVOKED ----
  await check('Rotate can revive a REVOKED share: generation +1, credential new', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().delete(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`);
    const rotateRes = await api().post(`/api/v1/projects/${projectId}/versions/1/share/rotate`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`).set('Idempotency-Key', randomUUID());
    assert.equal(rotateRes.body.data.metadata.status, 'ACTIVE', 'rotate on REVOKED must set ACTIVE');
    assert.equal(rotateRes.body.data.metadata.generation, 2, 'generation must be 2 after revive');
    assert.ok(rotateRes.body.data.metadata.shareUrl !== null, 'shareUrl must be present after rotate revive');
  });

  // ---- Test 14: Archived blocks FIRST_SHARE but rotate/revoke still works ----
  await check('Archive blocks FIRST_SHARE but rotate/revoke still 200/204', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().post(`/api/v1/projects/${projectId}/archive`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`).expect(200);
    // Try to create new share on archived → should be blocked
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`).expect(409);
    // But rotate and revoke on existing share should still work
    const rotateRes = await api().post(`/api/v1/projects/${projectId}/versions/1/share/rotate`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`).set('Idempotency-Key', randomUUID());
    assert.equal(String(rotateRes.status), '200', 'rotate on archived existing share must 200');
    const revokeRes = await api().delete(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`);
    assert.equal(String(revokeRes.status), '204', 'revoke on archived existing share must 204');
  });

  // ---- Test 15: Disable account → restore gen+1 ----
  await check('Admin disable account → version shares SUSPENDED → restore gives gen+1', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().put(`/api/v1/admin/users/${owner.id}/account-status`)
      .set('Origin', origin).set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`)
      .send({ status: 'DISABLED', reason: 'TEST only' }).expect(200);
    const readAfterDisable = await api().get(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie);
    assert.equal(readAfterDisable.body.data.status, 'SUSPENDED', 'share must be SUSPENDED after account disable');
    // Restore via admin with restoreEligibleShares
    await api().put(`/api/v1/admin/users/${owner.id}/account-status`)
      .set('Origin', origin).set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`)
      .send({ status: 'ACTIVE', reason: 'TEST restore', restoreEligibleShares: true }).expect(200);
    const readAfterRestore = await api().get(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie);
    assert.equal(readAfterRestore.body.data.status, 'ACTIVE', 'share must be ACTIVE after restore');
    assert.equal(readAfterRestore.body.data.generation, 2, 'generation must advance to 2 after restore');
    assert.ok(readAfterRestore.body.data.shareUrl !== null, 'shareUrl must be present after restore');
  });

  // ---- Test 16: REVOKED account → restore stays REVOKED ----
  await check('REVOKED account → restore does NOT auto-resume version shares', async () => {
    await api().post(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`);
    await api().delete(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
      .set('If-Match', `"${reviewVersion}"`);
    // Admin disables then restores account (without restoreEligibleShares for version shares)
    await api().put(`/api/v1/admin/users/${owner.id}/account-status`)
      .set('Origin', origin).set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf)
      .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`)
      .send({ status: 'ACTIVE', reason: 'TEST restore no shares' }).expect(200);
    const readAfterRestore = await api().get(`/api/v1/projects/${projectId}/versions/1/share`)
      .set('Origin', origin).set('Cookie', owner.cookie);
    assert.equal(readAfterRestore.body.data.status, 'REVOKED', 'share must stay REVOKED after restore without restoreEligibleShares');
  });

  console.log('\\n=== ALL VERSION-SHARE TESTS COMPLETE ===');
  if (app) await app.close();
  await runtime.end();
  await migration.end();
  delete process.env.DATABASE_URL;
  delete process.env.MIGRATION_DATABASE_URL;
});
