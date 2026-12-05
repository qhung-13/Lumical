import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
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

// I11-P01 grants live on a retained Version (shareable_calendar_versions), not
// on a Project row. The Version capture itself is covered by the finalization
// suites, so this suite seeds exactly one shareable snapshot and exercises the
// grant lifecycle through the owner and admin HTTP routes.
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
  await promisify(execFile)(process.execPath, ['scripts/prisma.mjs', 'migrate', 'deploy'], {
    cwd: backend,
    maxBuffer: 2 * 1024 * 1024,
  });
  const testing = Test.createTestingModule({ imports: [AppModule] });
  const module = await testing.compile();
  const app = module.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();

  let runtime;
  let migration;
  try {
    const api = () => request(app.getHttpServer());

    runtime = await connect(process.env.DATABASE_URL);
    migration = await connect(process.env.MIGRATION_DATABASE_URL);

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

    const register = (email) =>
      api()
        .post('/api/v1/auth/register')
        .set('Origin', origin)
        .set('Idempotency-Key', randomUUID())
        .send({ email, password })
        .expect(201);

    await register('owner@example.invalid');
    await register('other@example.invalid');
    await register('admin@example.invalid');

    const session = async (email) => {
      const response = await api()
        .post('/api/v1/auth/login')
        .set('Origin', origin)
        .send({ email, password })
        .expect(200);
      return {
        cookie: cookie(response),
        csrf: response.body.data.csrfToken,
        id: response.body.data.id,
      };
    };

    const adminAuth = await session('admin@example.invalid');
    await runtime.query("UPDATE lumical.users SET role='ADMIN' WHERE id=$1", [adminAuth.id]);
    const admin = await session('admin@example.invalid');
    const owner = await session('owner@example.invalid');
    const other = await session('other@example.invalid');

    // A published template is required before a Project can be created.
    const created = await api()
      .post('/api/v1/admin/templates')
      .set('Origin', origin)
      .set('Cookie', admin.cookie)
      .set('X-CSRF-Token', admin.csrf)
      .set('Idempotency-Key', randomUUID())
      .send({ category: 'GENERAL', revision: revision() })
      .expect(201);
    const templateId = created.body.data.id;
    await api()
      .put(`/api/v1/admin/templates/${templateId}/availability`)
      .set('Origin', origin)
      .set('Cookie', admin.cookie)
      .set('X-CSRF-Token', admin.csrf)
      .set('Idempotency-Key', randomUUID())
      .set('If-Match', '"1"')
      .send({ availability: 'ACTIVE', reason: 'TEST ONLY publish' })
      .expect(200);

    const project = await api()
      .post('/api/v1/projects')
      .set('Origin', origin)
      .set('Cookie', owner.cookie)
      .set('X-CSRF-Token', owner.csrf)
      .set('Idempotency-Key', randomUUID())
      .send({
        templateId,
        title: 'A year of memories',
        year,
        recipientName: 'Bà ngoại',
        stylePresetId: 'classic',
      })
      .expect(201);
    const projectId = project.body.data.id;
    const reviewVersion = project.body.data.version;

    // One capture transaction: the shareable root, its twelve Months, the two
    // pinned media rows and the AR mapping commit together, because the
    // deferred completeness constraint requires the whole graph.
    const versionId = randomUUID();
    const source = await mediaFixture(runtime, owner.id, 'READY');
    const reveal = await mediaFixture(runtime, owner.id, 'READY');
    const digest = (value) => createHash('sha256').update(value).digest('hex');
    const sourceRef = randomUUID();
    const revealRef = randomUUID();
    const artifactBytes = Buffer.from('synthetic retained artifact bytes');
    const preparedAt = new Date();
    await runtime.query('BEGIN');
    await runtime.query(
      'INSERT INTO lumical.finalization_sequences(project_id, owner_id, last_version_number) VALUES ($1,$2,1)',
      [projectId, owner.id],
    );
    await runtime.query(
      `INSERT INTO lumical.shareable_calendar_versions
         (id, project_id, owner_id, source_project_revision, reviewed_project_version,
          version_number, snapshot_format_version, title, year, recipient_name,
          template_id, template_revision_id, template_revision_number,
          template_name_vi, template_name_en, layout, style_preset)
       SELECT $1, p.id, p.owner_id, p.version, p.version, 1, 1, p.title, p.year, p.recipient_name,
              tr.template_id, tr.id, tr.revision, tr.name_vi, tr.name_en,
              tr.layout_definition, jsonb_build_object('id', p.style_preset_id)
       FROM lumical.calendar_projects p
       JOIN lumical.template_revisions tr ON tr.id = p.template_revision_id
       WHERE p.id = $2`,
      [versionId, projectId],
    );
    await runtime.query(
      `INSERT INTO lumical.shareable_month_snapshots(version_id, project_id, owner_id, month_number, caption)
       SELECT $1, $2, $3, n, CASE WHEN n = 1 THEN 'Original caption' END FROM generate_series(1, 12) n`,
      [versionId, projectId, owner.id],
    );
    await runtime.query(
      `INSERT INTO lumical.shareable_media_references
        (id, version_id, project_id, owner_id, asset_id, purpose, category, content_version,
         source_storage_reference, storage_key, storage_generation, content_hash, byte_length,
         mime_type, duration_ms, month_number, position, crop, alt_text)
       VALUES ($1,$2,$3,$4,$5,'MONTH_IMAGE','IMAGE',1,$6,$7,'generation-1',$8,42,'image/png',NULL,1,0,NULL,'Original photo'),
              ($9,$2,$3,$4,$10,'AR_REVEAL','IMAGE',1,$11,$12,'generation-1',$13,42,'image/png',NULL,NULL,NULL,NULL,NULL)`,
      [
        sourceRef, versionId, projectId, owner.id, source,
        `test-only:${source}`, `synthetic-retained/${source}`, digest(source),
        revealRef, reveal, `test-only:${reveal}`, `synthetic-retained/${reveal}`, digest(reveal),
      ],
    );
    await runtime.query(
      `INSERT INTO lumical.shareable_ar_snapshots
        (version_id, project_id, owner_id, source_revision, month_number, source_reference_id,
         source_purpose, source_position, source_hash, pixel_digest, region, compiler, transform,
         artifact_id, target_id, artifact_bytes, artifact_digest, prepared_at, mapping_digest,
         mapping_confirmed_at, reveal_reference_id, reveal_purpose, reveal_content_version, readable_text)
       VALUES ($1,$2,$3,1,1,$4,'MONTH_IMAGE',0,$5,$6,'{"x":0,"y":0,"width":128,"height":64}'::jsonb,
               'mindar-image-3.4.5','photo-focus-v1',$7,$8,$9,$10,$11,$12,$11,$13,'AR_REVEAL',1,'Original fallback')`,
      [
        versionId, projectId, owner.id, sourceRef, digest(source),
        digest('synthetic compiler raster'), randomUUID(), randomUUID(), artifactBytes,
        digest(artifactBytes), preparedAt, digest('mapping'), revealRef,
      ],
    );
    await runtime.query('COMMIT');

    const shareUrl = `/api/v1/projects/${projectId}/versions/${versionId}/share`;
    const asOwner = (call) =>
      call
        .set('Origin', origin)
        .set('Cookie', owner.cookie)
        .set('X-CSRF-Token', owner.csrf);
    const asAdmin = (call) =>
      call
        .set('Origin', origin)
        .set('Cookie', admin.cookie)
        .set('X-CSRF-Token', admin.csrf);

    let firstSecret = null;
    let firstKey = null;

    await check('POST share answers 201 with Location, ETag and generation 1', async () => {
      firstKey = randomUUID();
      const response = await asOwner(api().post(shareUrl))
        .set('Idempotency-Key', firstKey)
        .expect(201);
      assert.equal(response.headers.location, shareUrl);
      assert.equal(response.headers.etag, '"1"');
      assert.equal(response.headers['cache-control'], 'private, no-store');
      assert.equal(response.body.data.metadata.status, 'ACTIVE');
      assert.equal(response.body.data.metadata.generation, 1);
      assert.equal(response.body.data.metadata.version, 1);
      assert.equal(response.body.data.delivery, 'SECRET_DELIVERED');
      assert.match(response.body.data.shareUrl, /^\/share\/[0-9a-f-]{36}#[^#]+$/);
      firstSecret = response.body.data.shareUrl.split('#')[1];
    });

    await check('an authorized replay returns the same grant without rotating', async () => {
      const replay = await asOwner(api().post(shareUrl))
        .set('Idempotency-Key', firstKey)
        .expect(201);
      assert.equal(replay.body.data.metadata.version, 1);
      assert.equal(replay.body.data.metadata.generation, 1);
      assert.equal(replay.body.data.shareUrl.split('#')[1], firstSecret);
      const rows = await runtime.query(
        'SELECT count(*)::int AS count FROM lumical.calendar_version_shares WHERE version_id=$1',
        [versionId],
      );
      assert.equal(rows.rows[0].count, 1, 'a replay must not create a second grant');
    });

    await check('GET share serves scrubbed metadata only', async () => {
      const response = await asOwner(api().get(shareUrl)).expect(200);
      assert.equal(response.headers.etag, '"1"');
      assert.equal(response.body.data.status, 'ACTIVE');
      assert.equal(response.body.data.generation, 1);
      const serialized = JSON.stringify(response.body);
      assert.equal(serialized.includes('credential'), false, 'no credential digest leaves the API');
      assert.equal(serialized.includes(firstSecret), false, 'the raw secret never leaves the create response');
    });

    await check('GET share answers 404 for another account', async () => {
      await api()
        .get(shareUrl)
        .set('Origin', origin)
        .set('Cookie', other.cookie)
        .expect(404);
    });

    await check('a second first-grant is refused with 409', async () => {
      const response = await asOwner(api().post(shareUrl))
        .set('Idempotency-Key', randomUUID())
        .expect(409);
      assert.equal(response.body.error.code, 'CONFLICT');
    });

    await check('rotate advances generation and delivers a new secret', async () => {
      const response = await asOwner(api().post(`${shareUrl}/rotate`))
        .set('If-Match', '"1"')
        .set('Idempotency-Key', randomUUID())
        .expect(200);
      assert.equal(response.headers.etag, '"2"');
      assert.equal(response.body.data.metadata.generation, 2);
      assert.equal(response.body.data.metadata.version, 2);
      assert.notEqual(response.body.data.shareUrl.split('#')[1], firstSecret);
    });

    await check('rotate with a stale If-Match answers 412 and writes nothing', async () => {
      const response = await asOwner(api().post(`${shareUrl}/rotate`))
        .set('If-Match', '"1"')
        .set('Idempotency-Key', randomUUID())
        .expect(412);
      assert.equal(response.body.error.code, 'VERSION_CONFLICT');
      const row = await runtime.query(
        'SELECT generation, version FROM lumical.calendar_version_shares WHERE version_id=$1',
        [versionId],
      );
      assert.equal(row.rows[0].generation, 2);
      assert.equal(row.rows[0].version, 2);
    });

    await check('revoke answers 204, marks REVOKED and is idempotent', async () => {
      await asOwner(api().delete(shareUrl))
        .set('If-Match', '"2"')
        .expect(204);
      const read = await asOwner(api().get(shareUrl)).expect(200);
      assert.equal(read.body.data.status, 'REVOKED');
      assert.equal(read.body.data.version, 3);
      // A repeated revocation answers 204 even with a stale precondition.
      await asOwner(api().delete(shareUrl))
        .set('If-Match', '"1"')
        .expect(204);
      const after = await runtime.query(
        'SELECT version FROM lumical.calendar_version_shares WHERE version_id=$1',
        [versionId],
      );
      assert.equal(after.rows[0].version, 3, 'a repeated revocation writes nothing');
    });

    await check('rotate revives a REVOKED grant as a new generation', async () => {
      const response = await asOwner(api().post(`${shareUrl}/rotate`))
        .set('If-Match', '"3"')
        .set('Idempotency-Key', randomUUID())
        .expect(200);
      assert.equal(response.body.data.metadata.status, 'ACTIVE');
      assert.equal(response.body.data.metadata.generation, 3);
      assert.equal(response.body.data.metadata.version, 4);
    });

    const accountStatus = async () =>
      api()
        .get(`/api/v1/admin/users/${owner.id}/account-status`)
        .set('Origin', origin)
        .set('Cookie', admin.cookie)
        .expect(200);
    const changeStatus = async (etag, body) =>
      asAdmin(api().put(`/api/v1/admin/users/${owner.id}/account-status`))
        .set('If-Match', etag)
        .set('Idempotency-Key', randomUUID())
        .send(body)
        .expect(200);

    await check('disabling the account suspends the grant', async () => {
      const before = await accountStatus();
      await changeStatus(before.headers.etag, { status: 'DISABLED', reason: 'TEST only' });
      const row = await runtime.query(
        'SELECT status FROM lumical.calendar_version_shares WHERE version_id=$1',
        [versionId],
      );
      assert.equal(row.rows[0].status, 'SUSPENDED');
    });

    await check('restore without restoreEligibleShares leaves the grant SUSPENDED', async () => {
      const current = await accountStatus();
      await changeStatus(current.headers.etag, { status: 'ACTIVE', reason: 'TEST restore' });
      const ownerSession = await session('owner@example.invalid');
      const read = await api()
        .get(shareUrl)
        .set('Origin', origin)
        .set('Cookie', ownerSession.cookie)
        .expect(200);
      assert.equal(read.body.data.status, 'SUSPENDED');
    });

    await check('restoreEligibleShares resumes the grant with a fresh generation', async () => {
      const current = await accountStatus();
      await changeStatus(current.headers.etag, { status: 'DISABLED', reason: 'TEST only again' });
      const disabled = await accountStatus();
      await changeStatus(disabled.headers.etag, {
        status: 'ACTIVE',
        reason: 'TEST restore shares',
        restoreEligibleShares: true,
      });
      const ownerSession = await session('owner@example.invalid');
      const read = await api()
        .get(shareUrl)
        .set('Origin', origin)
        .set('Cookie', ownerSession.cookie)
        .expect(200);
      assert.equal(read.body.data.status, 'ACTIVE');
      assert.equal(read.body.data.generation, 4);
    });

    await check('ARCHIVED blocks a first grant but still manages the existing one', async () => {
      // Every earlier disable revoked the owner sessions, so sign in again
      // before touching Project or share state.
      const ownerSession = await session('owner@example.invalid');
      const archived = await api()
        .post(`/api/v1/projects/${projectId}/archive`)
        .set('Origin', origin)
        .set('Cookie', ownerSession.cookie)
        .set('X-CSRF-Token', ownerSession.csrf)
        .set('If-Match', `"${reviewVersion}"`)
        .set('Idempotency-Key', randomUUID())
        .expect(200);
      assert.equal(archived.body.data.status, 'ARCHIVED');

      const read = await api()
        .get(shareUrl)
        .set('Origin', origin)
        .set('Cookie', ownerSession.cookie)
        .expect(200);
      const current = `"${read.body.data.version}"`;
      const blocked = await api()
        .post(shareUrl)
        .set('Origin', origin)
        .set('Cookie', ownerSession.cookie)
        .set('X-CSRF-Token', ownerSession.csrf)
        .set('Idempotency-Key', randomUUID())
        .expect(409);
      assert.equal(blocked.body.error.code, 'INVALID_TRANSITION');
      const rotate = await api()
        .post(`${shareUrl}/rotate`)
        .set('Origin', origin)
        .set('Cookie', ownerSession.cookie)
        .set('X-CSRF-Token', ownerSession.csrf)
        .set('If-Match', current)
        .set('Idempotency-Key', randomUUID())
        .expect(200);
      assert.equal(rotate.body.data.metadata.status, 'ACTIVE');
    });

    console.log('=== ALL VERSION-SHARE TESTS COMPLETE ===');
  } finally {
    await app.close();
    if (runtime) await runtime.end();
    if (migration) await migration.end();
    delete process.env.DATABASE_URL;
    delete process.env.MIGRATION_DATABASE_URL;
  }
});
