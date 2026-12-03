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
const { MediaContent } = require('../dist/modules/media/application/owner-media.js');
const { RetainedMediaStage } = require('../dist/modules/calendar-projects/application/retained-media-stage.js');
const {
  MINDAR_COMPILER,
  SOURCE_TRANSFORM,
} = require('../dist/modules/calendar-projects/infrastructure/mindar-compiler.js');
const {
  arMappingFingerprint,
} = require('../dist/modules/calendar-projects/infrastructure/ar-mapping-fingerprint.js');

const backend = fileURLToPath(new URL('../', import.meta.url));
const password = '  TEST ONLY memory passphrase  ';
const origin = 'https://lumical.test';
const hash = (data) => createHash('sha256').update(data).digest('hex');
const year = new Date().getUTCFullYear() + 1;
const layout = {
  version: 1,
  type: 'PHOTO_FOCUS',
  monthCount: 12,
  maxImagesPerMonth: 4,
};
const artifactBytes = Buffer.from('synthetic retained artifact bytes');
const readableText = 'Original fallback';
// The synthetic provider derives each asset's bytes from its own binding, so
// a full or partial answer can be asserted against exactly the asset that
// asked for it instead of one shared blob. The staged digest is the SHA-256
// of those same bytes.
const TOTAL_BYTES = 42;
const CONTENT_TYPE = 'image/png';
const contentFor = (assetId) => {
  const seed = createHash('sha256').update(`retained:${assetId}`).digest();
  return Buffer.concat([seed, seed.subarray(0, 10)]); // 42 bytes
};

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

// The CR-S02 activation gate: no approved immutable retention strategy exists,
// so the production binding must fail fresh capture closed (503) and commit
// nothing. Tests override this port with the synthetic stage below.
class SyntheticRetainedStage extends RetainedMediaStage {
  constructor(db) {
    super();
    this.db = db;
  }
  async resolve(ownerId, projectId) {
    const { rows } = await this.db.query(
      `SELECT m.id, m.content_version, m.storage_reference, m.verified_bytes, m.content_type
       FROM lumical.project_month_media l
       JOIN lumical.calendar_months c ON c.id = l.month_id AND c.project_id = $1
       JOIN lumical.media_assets m ON m.id = l.asset_id AND m.owner_id = l.owner_id
       WHERE l.project_id = $1 AND l.owner_id = $2
       UNION
       SELECT m.id, m.content_version, m.storage_reference, m.verified_bytes, m.content_type
       FROM lumical.project_ar_experiences a
       JOIN lumical.media_assets m ON m.id = a.reveal_asset_id AND m.owner_id = a.owner_id
       WHERE a.project_id = $1 AND a.owner_id = $2`,
      [projectId, ownerId],
    );
    assert.ok(rows.length >= 2, 'the stage resolves the displayed and reveal assets');
    return rows.map((row) => ({
      assetId: row.id,
      ownerId,
      contentVersion: row.content_version,
      sourceStorageReference: row.storage_reference,
      storageKey: `synthetic-retained/${row.id}`,
      storageGeneration: 'generation-1',
      sourceContentHash: hash(contentFor(row.id)),
      contentHash: hash(contentFor(row.id)),
      byteLength: row.verified_bytes,
      mimeType: row.content_type,
    }));
  }
}

const fakeContent = {
  async fetch(req) {
    const bytes = contentFor(req.object.binding.assetId);
    const total = bytes.byteLength;
    const range = req.range;
    let start = 0;
    let end = total - 1;
    if (range) {
      if (range.kind === 'SUFFIX') start = Math.max(0, total - range.length);
      else {
        start = range.start;
        end = range.kind === 'OPEN' ? total - 1 : Math.min(range.end, total - 1);
      }
      if (start >= total || end < start)
        return { kind: 'RANGE_NOT_SATISFIABLE', totalBytes: total };
    }
    const length = end - start + 1;
    return {
      kind: 'CONTENT',
      status: range ? 206 : 200,
      contentType: CONTENT_TYPE,
      contentLength: length,
      totalBytes: total,
      ...(range ? { contentRange: { start, end } } : {}),
      ...(req.method === 'GET'
        ? {
            body: (async function* () {
              yield bytes.subarray(start, end + 1);
            })(),
          }
        : {}),
    };
  },
};

// The template revision's public contract, published through the Admin API.
const revision = () => ({
  name: { vi: 'Lịch mùa xuân', en: 'Spring calendar' },
  description: { vi: 'Mô tả', en: 'Description' },
  layout,
  presets: [
    { id: 'classic', name: { vi: 'Cổ điển', en: 'Classic' } },
    { id: 'minimal', name: { vi: 'Tối giản', en: 'Minimal' } },
  ],
  price: { currency: 'USD', unitPriceMinor: 1450 },
});

try {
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
    const runtime = await connect(process.env.DATABASE_URL);
    const migration = await connect(process.env.MIGRATION_DATABASE_URL);
    let app;

    const start = async (overrides = []) => {
      let testing = Test.createTestingModule({ imports: [AppModule] });
      for (const [token, value] of overrides)
        testing = testing.overrideProvider(token).useValue(value);
      const module = await testing.compile();
      app = module.createNestApplication({ logger: false });
      configureApp(app);
      await app.init();
    };
    const api = () => request(app.getHttpServer());
    const session = async (email) => {
      const response = await api().post('/api/v1/auth/login').set('Origin', origin)
        .send({ email, password }).expect(200);
      return {
        cookie: cookie(response),
        csrf: response.body.data.csrfToken,
        id: response.body.data.id,
      };
    };
    const register = (email) => api().post('/api/v1/auth/register').set('Origin', origin)
      .set('Idempotency-Key', randomUUID()).send({ email, password });

    let owner;
    let other;
    let projectId;
    let source;
    let reveal;
    let targetId;
    let reviewVersion;
    let first;
    let firstKey;

    try {
      // Setup runs against the real application with its default bindings: the
      // retained-media stage is the fail-closed production gate.
      await start();

      const adminAuth = await register('admin@example.invalid').expect(201);
      await migration.query("UPDATE lumical.users SET role='ADMIN' WHERE id=$1", [adminAuth.body.data.id]);
      const admin = await session('admin@example.invalid');
      const created = await api().post('/api/v1/admin/templates').set('Origin', origin)
        .set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf)
        .set('Idempotency-Key', randomUUID()).send({ category: 'GENERAL', revision: revision() }).expect(201);
      const templateId = created.body.data.id;
      await api().put(`/api/v1/admin/templates/${templateId}/availability`).set('Origin', origin)
        .set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf)
        .set('Idempotency-Key', randomUUID()).set('If-Match', '"1"')
        .send({ availability: 'ACTIVE', reason: 'TEST ONLY publish' }).expect(200);

      await register('owner@example.invalid').expect(201);
      owner = await session('owner@example.invalid');
      await register('other@example.invalid').expect(201);
      other = await session('other@example.invalid');

      const project = await api().post('/api/v1/projects').set('Origin', origin)
        .set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
        .set('Idempotency-Key', randomUUID())
        .send({
          templateId,
          title: 'A year of memories',
          year,
          recipientName: 'Bà ngoại',
          stylePresetId: 'classic',
        }).expect(201);
      projectId = project.body.data.id;

      // Displayed images and one Special Date establish the reviewed revision.
      source = await mediaFixture(runtime, owner.id, 'READY');
      const secondary = await mediaFixture(runtime, owner.id, 'READY');
      reveal = await mediaFixture(runtime, owner.id, 'READY');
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
        .send({ date: `${year}-03-14`, title: 'Sinh nhật', note: 'Ngày vui' }).expect(201);
      reviewVersion = Number(
        (await runtime.query('SELECT version FROM lumical.calendar_projects WHERE id=$1', [projectId])).rows[0].version,
      );
      assert.equal(reviewVersion, 2, 'the Special Date advanced the reviewed revision');

      // A prepared AR fixture at the current revision, matching CR-S03's
      // capture expectations (digest, raster and mapping confirmation).
      const artifactId = randomUUID();
      targetId = randomUUID();
      const sourceDigest = hash(contentFor(source));
      const pixelDigest = hash('synthetic compiler raster');
      const artifactDigest = hash(artifactBytes);
      const mapping = arMappingFingerprint(artifactId, targetId, {
        artifactDigest,
        sourceDigest,
        fallback: {
          projectId,
          ownerId: owner.id,
          projectVersion: reviewVersion,
          revealAssetId: reveal,
          revealContentVersion: 1,
          readableText,
        },
      });
      await runtime.query(
        `INSERT INTO lumical.ar_target_artifacts(id,project_id,owner_id,source_revision,target_id,status,
        artifact_reference,artifact_bytes,adapter_metadata,prepared_at)
        VALUES($1,$2,$3,$4,$5,'READY',$6,$7,$8,now())`,
        [
          artifactId,
          projectId,
          owner.id,
          reviewVersion,
          targetId,
          `db:ar:${artifactId}:${artifactDigest}`,
          artifactBytes,
          {
            compiler: MINDAR_COMPILER,
            transform: SOURCE_TRANSFORM,
            monthNumber: 1,
            layout: layout.type,
            regionWidth: 128,
            regionHeight: 64,
            sourceDigest,
            pixelDigest,
            sourceAssetId: source,
            sourceContentVersion: 1,
            revealAssetId: reveal,
            revealContentVersion: 1,
          },
        ],
      );
      await runtime.query(
        `INSERT INTO lumical.project_ar_experiences(id,project_id,owner_id,month_number,reveal_asset_id,readable_text,
        source_revision,preparation_status,target_artifact_id,reveal_content_version,mapping_confirmation_digest,mapping_confirmed_at)
        VALUES(gen_random_uuid(),$1,$2,1,$3,$4,$5,'READY',$6,1,$7,now())`,
        [projectId, owner.id, reveal, readableText, reviewVersion, artifactId, mapping],
      );

      const countVersions = async () => (
        await runtime.query(
          'SELECT count(*) AS count FROM lumical.shareable_calendar_versions WHERE project_id=$1',
          [projectId],
        )
      ).rows[0].count;
      // The no-grant invariant, checked at every capture milestone: sharing
      // and Commerce tables must stay untouched by the whole finalization
      // surface — initial capture, authorized replay and a new-key capture.
      const assertNoSharingState = async (milestone) => {
        for (const table of ['recipient_shares', 'recipient_access_sessions', 'orders']) {
          assert.equal(
            (await runtime.query(`SELECT count(*) FROM lumical.${table}`)).rows[0].count,
            '0',
            `${milestone}: lumical.${table} must stay empty`,
          );
        }
      };
      const finalize = (actor, body, options = {}) => {
        const key = options.key ?? randomUUID();
        let call = api().post(`/api/v1/projects/${projectId}/finalizations`)
          .set('Origin', options.origin ?? origin)
          .set('Cookie', actor.cookie);
        if (options.noKey !== true) call = call.set('Idempotency-Key', key);
        if (options.csrf !== false) call = call.set('X-CSRF-Token', actor.csrf);
        if (options.ifMatch !== null) call = call.set('If-Match', options.ifMatch ?? `"${reviewVersion}"`);
        return options.body === undefined ? call.send(body) : call.send(options.body);
      };

      await check('the gated production stage fails fresh capture closed before activation', async () => {
        const refused = await finalize(owner, { reviewedProjectVersion: reviewVersion }).expect(503);
        assert.deepEqual(
          { code: refused.body.error.code, retryable: refused.body.error.retryable },
          { code: 'PROVIDER_UNAVAILABLE', retryable: true },
        );
        assert.equal(await countVersions(), '0');
        assert.equal(
          (await runtime.query('SELECT count(*) FROM lumical.finalization_intents')).rows[0].count,
          '0',
          'a gated attempt binds no intent',
        );
      });

      // Swap in the synthetic retained-media stage and provider content so the
      // owner HTTP surface can be exercised end to end.
      await app.close();
      await start([
        [RetainedMediaStage, new SyntheticRetainedStage(runtime)],
        [MediaContent, fakeContent],
      ]);
      owner = await session('owner@example.invalid');
      other = await session('other@example.invalid');
      const total = await countVersions();

      await check('POST /finalizations answers 201 with Location and the durable receipt', async () => {
        // Transport guards run before any capture work.
        await api().post(`/api/v1/projects/${projectId}/finalizations`).set('Origin', origin)
          .set('Idempotency-Key', randomUUID()).send({ reviewedProjectVersion: reviewVersion }).expect(401);
        await api().post(`/api/v1/projects/${projectId}/finalizations`).set('Origin', origin)
          .set('Cookie', owner.cookie).set('Idempotency-Key', randomUUID())
          .send({ reviewedProjectVersion: reviewVersion }).expect(403);
        await finalize(owner, { reviewedProjectVersion: reviewVersion }, { origin: 'https://evil.example' }).expect(403);
        // §12/§9: missing precondition is 428, stale is 412, strict body and key are 422.
        await finalize(owner, { reviewedProjectVersion: reviewVersion }, { ifMatch: null }).expect(428);
        const stale = await finalize(owner, { reviewedProjectVersion: 1 }, { ifMatch: '"1"' }).expect(412);
        assert.deepEqual(
          { code: stale.body.error.code, currentVersion: stale.body.error.currentVersion },
          { code: 'VERSION_CONFLICT', currentVersion: reviewVersion },
        );
        await finalize(owner, { reviewedProjectVersion: 1 }).expect(422);
        await finalize(owner, { reviewedProjectVersion: reviewVersion, extra: true }).expect(422);
        await finalize(owner, { reviewedProjectVersion: reviewVersion }, { noKey: true }).expect(422);
        // Unknown and foreign scopes are the same safe 404.
        await api().post(`/api/v1/projects/${randomUUID()}/finalizations`).set('Origin', origin)
          .set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
          .set('Idempotency-Key', randomUUID()).set('If-Match', '"1"')
          .send({ reviewedProjectVersion: 1 }).expect(404);
        const foreign = await api().post(`/api/v1/projects/${projectId}/finalizations`).set('Origin', origin)
          .set('Cookie', other.cookie).set('X-CSRF-Token', other.csrf)
          .set('Idempotency-Key', randomUUID()).set('If-Match', `"${reviewVersion}"`)
          .send({ reviewedProjectVersion: reviewVersion }).expect(404);
        assert.equal(foreign.body.error.code, 'NOT_FOUND');
        assert.equal(await countVersions(), total, 'a refused capture writes nothing');

        firstKey = randomUUID();
        const response = await finalize(owner, { reviewedProjectVersion: reviewVersion }, { key: firstKey }).expect(201);
        first = response.body.data;
        assert.deepEqual(
          Object.keys(first).sort(),
          ['createdAt', 'projectId', 'reviewedProjectVersion', 'sourceProjectRevision', 'versionId', 'versionNumber'],
        );
        assert.equal(
          response.headers.location,
          `/api/v1/projects/${projectId}/versions/${first.versionId}`,
        );
        assert.equal(response.headers['cache-control'], 'private, no-store');
        assert.deepEqual(
          {
            projectId: first.projectId,
            versionNumber: first.versionNumber,
            sourceProjectRevision: first.sourceProjectRevision,
            reviewedProjectVersion: first.reviewedProjectVersion,
          },
          {
            projectId,
            versionNumber: 1,
            sourceProjectRevision: reviewVersion,
            reviewedProjectVersion: reviewVersion,
          },
        );
        assert.equal(await countVersions(), '1');
        // One atomic graph: root, twelve Months, pins, AR row and the intent.
        for (const [table, expected] of [
          ['shareable_month_snapshots', '12'],
          ['shareable_ar_snapshots', '1'],
          ['finalization_intents', '1'],
        ]) {
          assert.equal(
            (await runtime.query(`SELECT count(*) FROM lumical.${table} WHERE project_id=$1`, [projectId])).rows[0].count,
            expected,
          );
        }
        assert.equal(
          (await runtime.query(
            `SELECT count(*) FROM lumical.shareable_media_references
             WHERE project_id=$1 AND purpose='MONTH_IMAGE'`,
            [projectId],
          )).rows[0].count,
          '2',
        );
        assert.equal(
          (await runtime.query(
            `SELECT count(*) FROM lumical.shareable_media_references
             WHERE project_id=$1 AND purpose='AR_REVEAL'`,
            [projectId],
          )).rows[0].count,
          '1',
        );
        // Capture never creates recipient sharing or Commerce state.
        await assertNoSharingState('initial capture');
      });

      await check('an authorized replay returns the same receipt and a new key creates a second identity', async () => {
        const replay = await finalize(owner, { reviewedProjectVersion: reviewVersion }, { key: firstKey }).expect(201);
        assert.equal(replay.body.data.versionId, first.versionId, 'the same key replays one outcome');
        assert.equal(replay.body.data.versionNumber, first.versionNumber);
        assert.equal(
          replay.headers.location,
          `/api/v1/projects/${projectId}/versions/${first.versionId}`,
        );
        assert.equal(await countVersions(), '1', 'a replay must not capture a second graph');
        await assertNoSharingState('authorized replay');

        const second = await finalize(owner, { reviewedProjectVersion: reviewVersion }).expect(201);
        assert.notEqual(second.body.data.versionId, first.versionId, 'DG-01: two keys, two identities');
        assert.equal(second.body.data.versionNumber, 2);
        assert.equal(await countVersions(), '2');
        await assertNoSharingState('new-key capture');
      });

      await check('the version list is an owner-scoped cursor page of receipts', async () => {
        const page = await api().get(`/api/v1/projects/${projectId}/versions`)
          .set('Cookie', owner.cookie).expect(200);
        assert.equal(page.body.data.length, 2);
        assert.deepEqual(page.body.meta, { nextCursor: null, hasMore: false });
        const listed = page.body.data.map(receipt => receipt.versionId).sort();
        assert.equal(listed.length, 2, 'both retained identities are listed');
        assert.ok(listed.includes(first.versionId));
        for (const receipt of page.body.data)
          assert.deepEqual(
            Object.keys(receipt).sort(),
            ['createdAt', 'projectId', 'reviewedProjectVersion', 'sourceProjectRevision', 'versionId', 'versionNumber'],
          );
        // §13: owner scope runs before paging, so a foreign Project is the
        // same safe 404 — never an empty page hinting at someone else's row.
        await api().get(`/api/v1/projects/${projectId}/versions`)
          .set('Cookie', other.cookie).expect(404);
        // An owned Project with no retained Versions answers an empty page.
        const empty = await api().post('/api/v1/projects').set('Origin', origin)
          .set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
          .set('Idempotency-Key', randomUUID())
          .send({ templateId, title: 'Not finalized yet', year, recipientName: 'Bạn', stylePresetId: 'classic' })
          .expect(201);
        const blank = await api().get(`/api/v1/projects/${empty.body.data.id}/versions`)
          .set('Cookie', owner.cookie).expect(200);
        assert.deepEqual(blank.body, { data: [], meta: { nextCursor: null, hasMore: false } });
        await api().get(`/api/v1/projects/${empty.body.data.id}/versions`)
          .set('Cookie', other.cookie).expect(404);

        const seen = [];
        let cursor;
        for (let pageNumber = 0; pageNumber < 4; pageNumber += 1) {
          const response = await api()
            .get(`/api/v1/projects/${projectId}/versions?limit=1${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`)
            .set('Cookie', owner.cookie).expect(200);
          assert.equal(response.body.data.length, 1, 'a limit of one returns one row');
          seen.push(response.body.data[0].versionId);
          cursor = response.body.meta.nextCursor;
          if (!cursor) {
            assert.equal(response.body.meta.hasMore, false, 'the final page carries no cursor');
            break;
          }
          assert.equal(response.body.meta.hasMore, true);
        }
        assert.equal(new Set(seen).size, seen.length, 'a cursor must never repeat a row');
        assert.equal(seen.length, 2, 'paging covers every retained Version exactly once');
        assert.ok(seen.includes(first.versionId));

        for (const [query, path] of [['?limit=0', 'limit'], ['?limit=51', 'limit'], ['?limit=many', 'limit'],
          ['?cursor=', 'cursor'], ['?cursor=not-a-cursor', 'cursor']]) {
          const rejected = await api().get(`/api/v1/projects/${projectId}/versions${query}`)
            .set('Cookie', owner.cookie).expect(422);
          assert.equal(rejected.body.error.code, 'VALIDATION_FAILED', query);
          assert.equal(rejected.body.error.fieldErrors[0].path, path, query);
        }
        await api().get(`/api/v1/projects/${projectId}/versions`).expect(401);
        await api().get(`/api/v1/projects/${randomUUID()}/versions`).set('Cookie', owner.cookie).expect(404);
        await api().get(`/api/v1/projects/${projectId}/versions`).set('Cookie', other.cookie).expect(404);
      });

      let detail;
      await check('GET version detail serves the captured snapshot, scrubbed and ordered', async () => {
        const response = await api().get(`/api/v1/projects/${projectId}/versions/${first.versionId}`)
          .set('Cookie', owner.cookie).expect(200);
        detail = response.body.data;
        assert.equal(response.headers['cache-control'], 'private, no-store');
        assert.deepEqual(
          Object.keys(detail).sort(),
          ['ar', 'createdAt', 'months', 'projectId', 'recipientName', 'reviewedProjectVersion', 'snapshotFormatVersion',
            'sourceProjectRevision', 'specialDates', 'template', 'title', 'versionId', 'versionNumber', 'year'],
        );
        assert.equal(detail.snapshotFormatVersion, 1);
        assert.equal(detail.title, 'A year of memories');
        assert.equal(detail.recipientName, 'Bà ngoại');
        assert.equal(detail.year, year);
        assert.deepEqual(
          {
            revisionNumber: detail.template.revisionNumber,
            presetId: detail.template.presetId,
            vi: detail.template.name.vi,
            en: detail.template.name.en,
            layoutType: detail.template.layout.type,
          },
          { revisionNumber: 1, presetId: 'classic', vi: 'Lịch mùa xuân', en: 'Spring calendar', layoutType: 'PHOTO_FOCUS' },
        );
        assert.equal(detail.months.length, 12);
        assert.deepEqual(detail.months.map(month => month.monthNumber), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        for (const month of detail.months)
          assert.deepEqual(Object.keys(month).sort(), ['caption', 'images', 'monthNumber']);
        const firstMonth = detail.months[0];
        assert.equal(firstMonth.caption, null);
        assert.equal(firstMonth.images.length, 2);
        assert.deepEqual(firstMonth.images.map(image => image.position), [0, 1]);
        for (const image of firstMonth.images) {
          assert.deepEqual(Object.keys(image).sort(), ['altText', 'contentPath', 'crop', 'position', 'referenceId']);
          assert.equal(image.altText, 'Original photo');
          assert.equal(image.crop, null);
          assert.equal(
            image.contentPath,
            `/api/v1/projects/${projectId}/versions/${first.versionId}/media/${image.referenceId}/content`,
          );
        }
        assert.equal(detail.months.slice(1).every(month => month.images.length === 0), true);
        assert.equal(detail.specialDates.length, 1);
        assert.deepEqual(
          { date: detail.specialDates[0].date, title: detail.specialDates[0].title, note: detail.specialDates[0].note },
          { date: `${year}-03-14`, title: 'Sinh nhật', note: 'Ngày vui' },
        );
        assert.deepEqual(
          {
            monthNumber: detail.ar.monthNumber,
            targetId: detail.ar.target.targetId,
            artifactPath: detail.ar.target.artifactPath,
            readableText: detail.ar.reveal.readableText,
            mediaCategory: detail.ar.reveal.mediaCategory,
          },
          {
            monthNumber: 1,
            targetId,
            artifactPath: `/api/v1/projects/${projectId}/versions/${first.versionId}/ar/targets/${targetId}/artifact`,
            readableText,
            mediaCategory: 'IMAGE',
          },
        );
        assert.equal(
          detail.ar.reveal.contentPath,
          `/api/v1/projects/${projectId}/versions/${first.versionId}/media/${detail.ar.reveal.referenceId}/content`,
        );
        // §16: private storage bindings, digests and capture internals never leave.
        assert.equal(
          JSON.stringify(detail).match(/storageKey|storageGeneration|contentHash|capture_transaction|ownerId|test-only|synthetic-retained|cloudinary|uploadIntentId/),
          null,
        );
        // Unknown, foreign and malformed locators stay indistinguishable.
        await api().get(`/api/v1/projects/${projectId}/versions/${randomUUID()}`)
          .set('Cookie', owner.cookie).expect(404);
        await api().get(`/api/v1/projects/${projectId}/versions/${first.versionId}`)
          .set('Cookie', other.cookie).expect(404);
        await api().get(`/api/v1/projects/${projectId}/versions/not-a-uuid`)
          .set('Cookie', owner.cookie).expect(422);
        await api().get(`/api/v1/projects/${projectId}/versions/${first.versionId}`).expect(401);
      });

      await check('retained media bytes stream with GET, HEAD, Range and safe headers', async () => {
        const path = detail.months[0].images[0].contentPath;
        const get = await api().get(path).set('Cookie', owner.cookie).expect(200);
        assert.equal(get.headers['cache-control'], 'private, no-store');
        assert.equal(get.headers['x-content-type-options'], 'nosniff');
        assert.equal(get.headers['content-type'], 'image/png');
        assert.equal(get.headers['accept-ranges'], 'bytes');
        assert.match(get.headers.vary ?? '', /Cookie/);
        assert.equal(get.body.length, TOTAL_BYTES);
        assert.equal(JSON.stringify(get.headers).match(/cloudinary|res\.cloudinary/), null);
        // The full body is exactly this binding's bytes, and its stored
        // digest is the SHA-256 of what actually came back.
        const expected = contentFor(source);
        assert.ok(get.body.equals(expected), 'the full answer matches the asked asset');
        const stored = await runtime.query(
          'SELECT content_hash FROM lumical.shareable_media_references WHERE id=$1',
          [detail.months[0].images[0].referenceId],
        );
        assert.equal(stored.rows[0].content_hash, hash(get.body), 'the pinned digest matches the served bytes');

        const head = await api().head(path).set('Cookie', owner.cookie).expect(200);
        assert.equal(head.text ?? '', '', 'HEAD returns metadata without bytes');
        assert.equal(head.headers['content-length'], String(TOTAL_BYTES));

        const partial = await api().get(path).set('Cookie', owner.cookie).set('Range', 'bytes=0-9').expect(206);
        assert.equal(partial.headers['content-range'], `bytes 0-9/${TOTAL_BYTES}`);
        assert.equal(partial.headers['content-length'], '10');
        assert.equal(partial.body.length, 10);
        assert.ok(partial.body.equals(expected.subarray(0, 10)), 'the prefix is this asset’s prefix');
        const open = await api().get(path).set('Cookie', owner.cookie).set('Range', 'bytes=20-').expect(206);
        assert.equal(open.headers['content-range'], `bytes 20-41/${TOTAL_BYTES}`);
        assert.equal(open.body.length, 22);
        assert.ok(open.body.equals(expected.subarray(20)), 'the suffix is this asset’s suffix');
        const unsatisfiable = await api().get(path).set('Cookie', owner.cookie).set('Range', 'bytes=999-').expect(416);
        assert.equal(unsatisfiable.headers['content-range'], `bytes */${TOTAL_BYTES}`);
        const multiple = await api().get(path).set('Cookie', owner.cookie).set('Range', 'bytes=0-9,20-29').expect(416);
        assert.equal(multiple.headers['content-range'], `bytes */${TOTAL_BYTES}`);
        // If-Range that no longer matches asks for the whole representation.
        const fresh = await api().get(path).set('Cookie', owner.cookie)
          .set('Range', 'bytes=0-9').set('If-Range', 'W/"stale"').expect(200);
        assert.equal(fresh.body.length, TOTAL_BYTES);
        assert.ok(fresh.body.equals(expected), 'a whole answer still carries this asset’s bytes');

        // Every other retained binding streams its own distinct bytes: the
        // second displayed photo and the AR reveal are never the first one.
        const secondPath = detail.months[0].images[1].contentPath;
        const secondGet = await api().get(secondPath).set('Cookie', owner.cookie).expect(200);
        assert.ok(secondGet.body.equals(contentFor(secondary)), 'the second slot serves its own asset');
        assert.equal(secondGet.body.equals(expected), false, 'two bindings never share bytes');

        const revealPath = detail.ar.reveal.contentPath;
        const revealGet = await api().get(revealPath).set('Cookie', owner.cookie).expect(200);
        assert.equal(revealGet.body.length, TOTAL_BYTES);
        assert.ok(revealGet.body.equals(contentFor(reveal)), 'the reveal serves its own asset');
        assert.equal(revealGet.body.equals(expected), false, 'the reveal is not a displayed photo');
        const revealPartial = await api().get(revealPath).set('Cookie', owner.cookie)
          .set('Range', 'bytes=0-4').expect(206);
        assert.ok(revealPartial.body.equals(contentFor(reveal).subarray(0, 5)), 'the reveal prefix matches');

        const referenceId = detail.months[0].images[0].referenceId;
        await api().get(path).set('Cookie', other.cookie).expect(404);
        await api().head(path).set('Cookie', other.cookie).expect(404);
        await api().get(path.replace(first.versionId, randomUUID())).set('Cookie', owner.cookie).expect(404);
        await api().get(path.replace(referenceId, randomUUID())).set('Cookie', owner.cookie).expect(404);
        await api().get(path.replace(projectId, randomUUID())).set('Cookie', owner.cookie).expect(404);
        await api().get(path).expect(401);
        await api().get(path.replace(referenceId, 'not-a-uuid')).set('Cookie', owner.cookie).expect(422);
      });

      await check('retained AR artifact bytes come from the captured row, never a live pointer', async () => {
        const path = detail.ar.target.artifactPath;
        const get = await api().get(path).set('Cookie', owner.cookie).expect(200);
        assert.equal(get.headers['cache-control'], 'private, no-store');
        assert.equal(get.headers['x-content-type-options'], 'nosniff');
        assert.equal(get.headers['content-type'], 'application/octet-stream');
        assert.equal(Buffer.from(get.body).toString(), artifactBytes.toString());

        const head = await api().head(path).set('Cookie', owner.cookie).expect(200);
        assert.equal(head.text ?? '', '');
        assert.equal(head.headers['content-length'], String(artifactBytes.length));

        const partial = await api().get(path).set('Cookie', owner.cookie).set('Range', 'bytes=0-4').expect(206);
        assert.equal(partial.headers['content-range'], `bytes 0-4/${artifactBytes.length}`);
        assert.equal(partial.body.length, 5);
        const unsatisfiable = await api().get(path).set('Cookie', owner.cookie).set('Range', 'bytes=999-').expect(416);
        assert.equal(unsatisfiable.headers['content-range'], `bytes */${artifactBytes.length}`);

        await api().get(path).set('Cookie', other.cookie).expect(404);
        await api().get(
          `/api/v1/projects/${projectId}/versions/${first.versionId}/ar/targets/${randomUUID()}/artifact`,
        ).set('Cookie', owner.cookie).expect(404);
        await api().get(path).expect(401);

        // Damaged retained bytes fail closed as 409, never as a partial body.
        // The table enforces digest = sha256(bytes), so the disposable database
        // briefly relaxes that CHECK to imitate on-rest corruption.
        await migration.query(
          'ALTER TABLE lumical.shareable_ar_snapshots DROP CONSTRAINT shareable_ar_facts_check',
        );
        try {
          await migration.query(
            'UPDATE lumical.shareable_ar_snapshots SET artifact_digest=$2 WHERE version_id=$1',
            [first.versionId, '0'.repeat(64)],
          );
          const damaged = await api().get(path).set('Cookie', owner.cookie).expect(409);
          assert.equal(damaged.body.error.code, 'MEDIA_UNAVAILABLE');
        } finally {
          await migration.query(
            'UPDATE lumical.shareable_ar_snapshots SET artifact_digest=$2 WHERE version_id=$1',
            [first.versionId, hash(artifactBytes)],
          );
          await migration.query(
            'ALTER TABLE lumical.shareable_ar_snapshots ADD CONSTRAINT shareable_ar_facts_check CHECK (' +
              'source_revision > 0 AND source_purpose = \'MONTH_IMAGE\' AND source_position = 0' +
              ' AND reveal_purpose = \'AR_REVEAL\' AND reveal_content_version > 0' +
              ' AND octet_length(artifact_bytes) BETWEEN 1 AND 8388608 AND artifact_digest = encode(sha256(artifact_bytes), \'hex\')' +
              ' AND pixel_digest ~ \'^[0-9a-f]{64}$\' AND mapping_digest ~ \'^[0-9a-f]{64}$\' AND mapping_confirmed_at >= prepared_at' +
              ' AND length(btrim(compiler)) > 0 AND length(btrim(transform)) > 0' +
              ' AND jsonb_typeof(region) = \'object\' AND length(btrim(readable_text)) > 0)',
          );
        }
        await api().get(path).set('Cookie', owner.cookie).expect(200);
      });

      await check('Archived Projects keep their retained history while fresh capture refuses', async () => {
        const archived = await api().post(`/api/v1/projects/${projectId}/archive`)
          .set('Origin', origin).set('Cookie', owner.cookie).set('X-CSRF-Token', owner.csrf)
          .set('If-Match', `"${reviewVersion}"`).expect(200);
        assert.equal(archived.body.data.status, 'ARCHIVED');
        const archivedVersion = archived.body.data.version;

        const page = await api().get(`/api/v1/projects/${projectId}/versions`)
          .set('Cookie', owner.cookie).expect(200);
        assert.equal(page.body.data.length, 2, 'archive never hides retained history');
        const read = await api().get(`/api/v1/projects/${projectId}/versions/${first.versionId}`)
          .set('Cookie', owner.cookie).expect(200);
        assert.equal(read.body.data.versionId, first.versionId);

        const refused = await finalize(owner, { reviewedProjectVersion: archivedVersion }, {
          ifMatch: `"${archivedVersion}"`,
        }).expect(409);
        assert.equal(refused.body.error.code, 'INVALID_TRANSITION');
        assert.equal(await countVersions(), '2', 'a refused capture writes nothing');
      });
    } finally {
      if (app) await app.close();
      await runtime.end();
      await migration.end();
    }
  });
} finally {
  delete process.env.DATABASE_URL;
  delete process.env.MIGRATION_DATABASE_URL;
}
