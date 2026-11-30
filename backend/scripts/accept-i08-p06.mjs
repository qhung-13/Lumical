// I08-P06 — Preparation and readiness acceptance proof.
//
// TEST ONLY, synthetic content. This harness runs the real Nest composition,
// a disposable PostgreSQL and the real MindARTargetCompiler. The only
// substitution is MediaContent.fetch, which serves the committed synthetic
// image bytes (there is no Cloudinary account in an offline acceptance run).
// No fake compiler, no synthetic artifact row and no mocked preparation
// result is presented as genuine evidence.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import pg from 'pg';
import request from 'supertest';
import { withDisposablePostgres } from './disposable-postgres.mjs';
import {
  mediaFixture,
  projectFixture,
} from '../test/database/fixtures.mjs';

const require = createRequire(import.meta.url);
const { Test } = require('@nestjs/testing');
const { AppModule } = require('../dist/app.module.js');
const { configureApp } = require('../dist/config/configure-app.js');
const { Clock } = require('../dist/modules/identity/application/ports.js');
const {
  MediaContent,
} = require('../dist/modules/media/application/owner-media.js');
const {
  PrepareTarget,
} = require('../dist/modules/calendar-projects/application/prepare-target.js');
const {
  ProjectOwnerService,
} = require('../dist/modules/calendar-projects/application/project-owner.js');
const {
  ProjectRepository,
} = require('../dist/modules/calendar-projects/application/project-repository.js');
const {
  ReadinessRepository,
} = require('../dist/modules/calendar-projects/application/readiness-repository.js');
const {
  projectReadiness,
} = require('../dist/modules/calendar-projects/domain/readiness.js');
const {
  publicPreviewReadiness,
} = require('../dist/modules/calendar-projects/domain/public-preview-readiness.js');
const {
  PrismaDatabase,
} = require('../dist/platform/database/infrastructure/prisma-database.js');
const {
  Transactions,
} = require('../dist/platform/database/application/transactions.js');
const {
  seedSynthetic,
  syntheticIds,
} = require('../dist/platform/database/infrastructure/synthetic-seed.js');

const backend = fileURLToPath(new URL('..', import.meta.url));
const origin = 'https://lumical.test';
const POSTGRES_IMAGE = 'postgres:17.11-bookworm';
const now = new Date('2026-11-30T00:00:00Z');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const results = [];
const facts = {};
async function case_(id, title, work) {
  const started = Date.now();
  const detail = await work();
  const ms = Date.now() - started;
  results.push({ id, title, status: 'PASS', ms, detail });
  console.log(`PASS ${id} (${ms} ms): ${title}`);
  return detail;
}
function barrier() {
  let release;
  const promise = new Promise((resolve) => {
    release = resolve;
  });
  return { promise, release };
}
const bytesOf = (response) =>
  Buffer.isBuffer(response.body)
    ? response.body
    : Buffer.from(response.text ?? '', 'binary');

async function environment() {
  const run = async (command, args) => {
    try {
      const { stdout } = await promisify(execFile)(command, args);
      return stdout.trim();
    } catch {
      return null;
    }
  };
  facts.environment = {
    date: new Date().toISOString(),
    commit: await run('git', ['rev-parse', 'HEAD']),
    branch: await run('git', ['rev-parse', '--abbrev-ref', 'HEAD']),
    node: process.version,
    pnpm: await run('pnpm', ['--version']),
    docker: await run('docker', ['--version']),
    postgresImage: POSTGRES_IMAGE,
    platform: `${process.platform}/${process.arch}`,
    syntheticSource: 'spikes/ar/fixtures/targets/version-a.png',
  };
}

await environment();

await withDisposablePostgres(async ({ url }) => {
  Object.assign(process.env, {
    NODE_ENV: 'production',
    IDENTITY_COOKIE_MODE: 'https',
    IDENTITY_SECRET_KEY: randomBytes(32).toString('hex'),
    IDENTITY_ALLOWED_ORIGINS: origin,
    IDENTITY_AUTH_ATTEMPTS: '1000',
    IDENTITY_TRUSTED_PROXY_IPS: '',
    DATABASE_URL: url('runtime', 'lumical_i01_blank'),
    MIGRATION_DATABASE_URL: url('migration', 'lumical_i01_blank'),
  });
  await promisify(execFile)(
    process.execPath,
    ['scripts/prisma.mjs', 'migrate', 'deploy'],
    { cwd: backend },
  );

  const db = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 2000,
  });
  await db.connect();
  const targetImage = await readFile(
    new URL('../../spikes/ar/fixtures/targets/version-a.png', import.meta.url),
  );
  const imageDigest = sha256(targetImage);

  // Only storage bytes are substituted; the compiler, database, jobs,
  // readiness query and HTTP layer stay real.
  let fetchCalls = 0;
  let fetchBarrier;
  const blockFetch = () => {
    const entered = barrier();
    const resume = barrier();
    fetchBarrier = { entered, resume };
    return { entered, resume };
  };
  const mediaFetch = async () => {
    fetchCalls += 1;
    if (fetchBarrier) {
      fetchBarrier.entered.release();
      await fetchBarrier.resume.promise;
    }
    return {
      kind: 'CONTENT',
      status: 200,
      contentType: 'image/png',
      contentLength: targetImage.length,
      totalBytes: targetImage.length,
      body: [targetImage],
    };
  };

  let app;
  try {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue({ now: () => now })
      .overrideProvider(MediaContent)
      .useValue({ fetch: mediaFetch })
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    await seedSynthetic(app.get(PrismaDatabase));

    const api = request(app.getHttpServer());
    const register = async (name) => {
      const response = await api
        .post('/api/v1/auth/register')
        .set('Origin', origin)
        .set('Idempotency-Key', randomUUID())
        .send({
          email: `${name}@example.invalid`,
          password: 'TEST ONLY memory passphrase',
        })
        .expect(201);
      const cookie = response.headers['set-cookie'][0].split(';')[0];
      return {
        id: response.body.data.id,
        csrf: response.body.data.csrfToken,
        cookie,
        browser: { secret: cookie.slice(cookie.indexOf('=') + 1) },
      };
    };
    const owner = await register('i08-proof-owner');
    const outsider = await register('i08-proof-outsider');
    const service = app.get(ProjectOwnerService);
    const repository = app.get(ProjectRepository);
    const readinessRepository = app.get(ReadinessRepository);
    const transactions = app.get(Transactions);
    const worker = app.get(PrepareTarget);

    const newProject = async () => {
      const id = await projectFixture(db, owner.id, syntheticIds.revision, {
        nameVi: 'Mẫu',
        nameEn: 'Synthetic',
        presetId: 'synthetic-neutral',
        unitPriceMinor: 1450,
        style: {
          version: 1,
          type: 'PHOTO_FOCUS',
          monthCount: 12,
          maxImagesPerMonth: 4,
        },
      });
      await db.query(
        `INSERT INTO lumical.calendar_months (id,project_id,month_number)
         SELECT gen_random_uuid(),$1,n FROM generate_series(1,12) n`,
        [id],
      );
      return id;
    };
    const base = (id) => `/api/v1/projects/${id}`;
    const putMonth = (id, version, assetId) =>
      api
        .put(`${base(id)}/months/1`)
        .set('Cookie', owner.cookie)
        .set('Origin', origin)
        .set('X-CSRF-Token', owner.csrf)
        .set('If-Match', `"${version}"`)
        .send({ images: [{ assetId, altText: 'Synthetic calendar photograph' }] });
    const writeAR = (id, version, assetId, text = 'A meaningful synthetic memory') =>
      api
        .put(`${base(id)}/ar`)
        .set('Cookie', owner.cookie)
        .set('Origin', origin)
        .set('X-CSRF-Token', owner.csrf)
        .set('If-Match', `"${version}"`)
        .set('Idempotency-Key', randomUUID())
        .send({ monthNumber: 1, revealAssetId: assetId, readableText: text });
    const runWorker = async () => {
      const signal = new AbortController().signal;
      let passes = 0;
      while (passes < 20 && (await worker.runBatch(1, signal))) passes += 1;
      return passes;
    };
    const job = async (projectId, version) =>
      (
        await db.query(
          `SELECT condition,safe_error_code,attempts FROM lumical.job_records
           WHERE operation_identity=$1`,
          [`AR_PREPARE:${projectId}:${version}`],
        )
      ).rows[0] ?? null;
    const artifacts = async (projectId) =>
      (
        await db.query(
          `SELECT id,source_revision,target_id,status,artifact_reference,
                  artifact_bytes,adapter_metadata,prepared_at
           FROM lumical.ar_target_artifacts WHERE project_id=$1
           ORDER BY prepared_at,id`,
          [projectId],
        )
      ).rows;
    const specialDateCount = async (projectId) =>
      Number(
        (
          await db.query(
            'SELECT count(*)::int AS count FROM lumical.special_dates WHERE project_id=$1',
            [projectId],
          )
        ).rows[0].count,
      );

    // ---------------------------------------------------------------------
    // P06-01 — fresh setup and genuine preparation through the real adapter.
    // ---------------------------------------------------------------------
    const project = await newProject();
    const image = await mediaFixture(db, owner.id, 'READY', {
      verifiedBytes: targetImage.length,
    });
    const monthWrite = await putMonth(project, 1, image).expect(200);
    assert.equal(monthWrite.body.data.projectVersion, 2);
    const arWrite = await writeAR(project, 2, image).expect(200);
    assert.equal(arWrite.body.data.projectVersion, 3);
    assert.equal(arWrite.body.data.status, 'PREPARING');

    let prepared;
    await case_(
      'P06-01',
      'Fresh setup: owner write -> after-commit AR_PREPARE job -> real MindAR compile -> revision-pinned READY artifact',
      async () => {
        const started = Date.now();
        const passes = await runWorker();
        const compileMs = Date.now() - started;
        assert(passes >= 1, 'The AR preparation job was never claimed.');
        const state = await job(project, 3);
        assert.deepEqual(state, {
          condition: 'COMPLETED',
          safe_error_code: null,
          attempts: 1,
        });
        const rows = await artifacts(project);
        assert.equal(rows.length, 1);
        const artifact = rows[0];
        const bytes = Buffer.from(artifact.artifact_bytes);
        const metadata = artifact.adapter_metadata;
        assert.equal(artifact.status, 'READY');
        assert.equal(artifact.source_revision, 3);
        assert.ok(artifact.prepared_at instanceof Date);
        assert.ok(bytes.length > 0 && bytes.length <= 8 * 1024 * 1024);
        // V08: the artifact reference is the full SHA-256 of the stored bytes.
        assert.equal(artifact.artifact_reference, `db:ar:${artifact.id}:${sha256(bytes)}`);
        // V08: the pinned source is exactly the saved, verified synthetic image.
        assert.equal(metadata.sourceDigest, imageDigest);
        assert.match(metadata.pixelDigest, /^[a-f0-9]{64}$/);
        assert.notEqual(metadata.pixelDigest, metadata.sourceDigest);
        assert.equal(metadata.compiler, 'mind-ar@1.2.5/tfjs@4.22.0/cpu/sharp@0.35.5');
        assert.equal(
          metadata.transform,
          'primary-month-image/auto-orient/fit-1024/white-srgb/v1',
        );
        assert.equal(metadata.monthNumber, 1);
        assert.equal(metadata.sourceAssetId, image);
        assert.equal(metadata.revealAssetId, image);
        assert.equal(typeof metadata.sourceContentVersion, 'number');
        assert.equal(metadata.sourceContentVersion, metadata.revealContentVersion);
        const config = await db.query(
          `SELECT preparation_status,target_artifact_id,source_revision
           FROM lumical.project_ar_experiences WHERE project_id=$1`,
          [project],
        );
        assert.deepEqual(config.rows, [
          {
            preparation_status: 'READY',
            target_artifact_id: artifact.id,
            source_revision: 3,
          },
        ]);
        assert.equal(fetchCalls, 1);
        prepared = { artifact, bytes, metadata, compileMs };
        return {
          recipe: 'real MindARTargetCompiler / worker_threads / tfjs 4.22.0',
          fetchCalls,
          compileMs,
          artifactBytes: bytes.length,
          artifactReferencePinned: true,
          sourceRevision: artifact.source_revision,
          targetId: artifact.target_id,
          digests: {
            source: metadata.sourceDigest,
            pixel: metadata.pixelDigest,
            artifact: sha256(bytes),
          },
        };
      },
    );
    facts.preparation = prepared
      ? {
          artifactBytes: prepared.bytes.length,
          compileMs: prepared.compileMs,
          targetId: prepared.artifact.target_id,
          sourceDigest: prepared.metadata.sourceDigest,
          pixelDigest: prepared.metadata.pixelDigest,
          artifactDigest: sha256(prepared.bytes),
        }
      : null;

    // ---------------------------------------------------------------------
    // P06-02 — owner target, reveal and camera-free fallback are the same
    // authorized meaningful content.
    // ---------------------------------------------------------------------
    await case_(
      'P06-02',
      'Owner target + reveal + authorized camera-free fallback resolve identical authorized content',
      async () => {
        const targetId = prepared.artifact.target_id;
        const pinned = await api
          .get(`${base(project)}/ar/reveal?projectVersion=3&targetId=${targetId}`)
          .set('Cookie', owner.cookie)
          .expect(200);
        const fallback = await api
          .get(`${base(project)}/ar/reveal?projectVersion=3`)
          .set('Cookie', owner.cookie)
          .expect(200);
        const preview = await api
          .get(`${base(project)}/ar/preview`)
          .set('Cookie', owner.cookie)
          .expect(200);
        assert.deepEqual(pinned.body.data.config, fallback.body.data.config);
        assert.deepEqual(preview.body.data.config, fallback.body.data.config);
        assert.equal(fallback.body.data.config.readableText, 'A meaningful synthetic memory');
        assert.equal(pinned.body.data.reveal.contentVersion, fallback.body.data.reveal.contentVersion);
        assert.equal(pinned.body.data.target.available, true);
        assert.equal(pinned.body.data.target.sourceRevision, 3);
        for (const response of [pinned, fallback, preview]) {
          assert.match(response.headers['cache-control'], /private/);
          assert.match(response.headers['cache-control'], /no-store/);
        }
        // Camera-free fallback streams the owner's authorized reveal bytes.
        for (const contentPath of [
          pinned.body.data.reveal.contentPath,
          fallback.body.data.reveal.contentPath,
        ]) {
          const content = await api
            .get(contentPath)
            .set('Cookie', owner.cookie)
            .expect(200);
          assert.match(content.headers['cache-control'], /private, no-store/);
          assert.equal(content.headers['x-content-type-options'], 'nosniff');
          assert.equal(
            Number(content.headers['content-length']),
            targetImage.length,
          );
          assert.equal(sha256(bytesOf(content)), imageDigest);
        }
        // The prepared target bytes are the owner's compiled artifact, unchanged.
        const download = await api
          .get(`${base(project)}/ar/targets/${targetId}/artifact?projectVersion=3`)
          .set('Cookie', owner.cookie)
          .expect(200);
        assert.equal(download.headers['content-type'], 'application/octet-stream');
        assert.match(download.headers['cache-control'], /private, no-store/);
        assert.equal(sha256(bytesOf(download)), sha256(prepared.bytes));
        const range = await api
          .get(`${base(project)}/ar/targets/${targetId}/artifact`)
          .set('Cookie', owner.cookie)
          .set('Range', 'bytes=2-7')
          .expect(206);
        assert.deepEqual(bytesOf(range), prepared.bytes.subarray(2, 8));
        assert.equal(
          range.headers['content-range'],
          `bytes 2-7/${prepared.bytes.length}`,
        );
        return {
          targetId,
          readableTextEqual: true,
          fallbackBytesEqual: true,
          targetBytesEqual: true,
          prefix: prepared.bytes.subarray(0, 12).toString('hex'),
        };
      },
    );

    // ---------------------------------------------------------------------
    // P06-03 — wrong owner, unknown, stale and unready paths fail safely,
    // and corrupted provenance/integrity never serves the target.
    // ---------------------------------------------------------------------
    await case_(
      'P06-03',
      'Wrong-owner, unknown, stale and unready targets fail closed without leaking other-owner bytes',
      async () => {
        const targetId = prepared.artifact.target_id;
        const revealPath = `${base(project)}/ar/reveal?projectVersion=3&targetId=${targetId}`;
        const artifactPath = `${base(project)}/ar/targets/${targetId}/artifact`;
        // Authorization precedes target lookup.
        await api.get(revealPath).expect(401);
        await api.get(artifactPath).expect(401);
        await api.get(`${base(project)}/ar/preview`).set('Cookie', outsider.cookie).expect(404);
        await api.get(`${base(randomUUID())}/ar/preview`).set('Cookie', owner.cookie).expect(404);
        await api.get(`${base(randomUUID())}/ar/reveal?projectVersion=3`).set('Cookie', owner.cookie).expect(404);
        // Unknown target id inside the owner's own project.
        await api.get(`${base(project)}/ar/reveal?projectVersion=3&targetId=${randomUUID()}`).set('Cookie', owner.cookie).expect(404);
        await api.get(`${base(project)}/ar/targets/${randomUUID()}/artifact`).set('Cookie', owner.cookie).expect(404);
        // Stale pinned revisions never resolve.
        await api.get(`${base(project)}/ar/reveal?projectVersion=2&targetId=${targetId}`).set('Cookie', owner.cookie).expect(412);
        await api.get(`${artifactPath}?projectVersion=2`).set('Cookie', owner.cookie).expect(412);
        // Not-yet-ready / unavailable configuration serves no target but keeps fallback.
        for (const status of ['PREPARING', 'UNAVAILABLE']) {
          await db.query(
            'UPDATE lumical.project_ar_experiences SET preparation_status=$2 WHERE project_id=$1',
            [project, status],
          );
          try {
            await api.get(revealPath).set('Cookie', owner.cookie).expect(404);
            await api.get(`${artifactPath}?projectVersion=3`).set('Cookie', owner.cookie).expect(404);
            const fallback = await api
              .get(`${base(project)}/ar/reveal?projectVersion=3`)
              .set('Cookie', owner.cookie)
              .expect(200);
            assert.equal(fallback.body.data.config.readableText, 'A meaningful synthetic memory');
          } finally {
            await db.query(
              "UPDATE lumical.project_ar_experiences SET preparation_status='READY' WHERE project_id=$1",
              [project],
            );
          }
        }
        // V08 integrity: stored bytes are immutable, and reference/byte digest
        // mismatch is rejected by the database even for a direct writer.
        const corruptId = randomUUID();
        const corruptTarget = randomUUID();
        await assert.rejects(
          db.query(
            `INSERT INTO lumical.ar_target_artifacts
             (id,project_id,owner_id,source_revision,target_id,status,
              artifact_reference,prepared_at,adapter_metadata,artifact_bytes)
             VALUES($1,$2,$3,3,$4,'READY','db:ar:corrupt',now(),$5,$6)`,
            [
              corruptId,
              project,
              owner.id,
              corruptTarget,
              { ...prepared.metadata, sourceDigest: 'invalid' },
              Uint8Array.from(Buffer.from('synthetic corrupt artifact')),
            ],
          ),
          { code: '23514' },
        );
        // Provenance that fails verification cannot be served, while the
        // authorized fallback stays available.
        const badBytes = Buffer.from('synthetic unverified artifact');
        const badDigest = sha256(badBytes);
        await db.query(
          `INSERT INTO lumical.ar_target_artifacts
           (id,project_id,owner_id,source_revision,target_id,status,
            artifact_reference,prepared_at,adapter_metadata,artifact_bytes)
           VALUES($1,$2,$3,3,$4,'READY',$5,now(),$6,$7)`,
          [
            corruptId,
            project,
            owner.id,
            corruptTarget,
            `db:ar:${corruptId}:${badDigest}`,
            { ...prepared.metadata, sourceDigest: 'invalid' },
            Uint8Array.from(badBytes),
          ],
        );
        await db.query(
          'UPDATE lumical.project_ar_experiences SET target_artifact_id=$2 WHERE project_id=$1',
          [project, corruptId],
        );
        try {
          const preview = await api
            .get(`${base(project)}/ar/preview`)
            .set('Cookie', owner.cookie)
            .expect(200);
          assert.equal(preview.body.data.target.available, false);
          await api.get(`${base(project)}/ar/targets/${corruptTarget}/artifact?projectVersion=3`).set('Cookie', owner.cookie).expect(404);
          await api.get(`${base(project)}/ar/reveal?projectVersion=3&targetId=${corruptTarget}`).set('Cookie', owner.cookie).expect(404);
          const fallback = await api
            .get(`${base(project)}/ar/reveal?projectVersion=3`)
            .set('Cookie', owner.cookie)
            .expect(200);
          assert.equal(fallback.body.data.config.readableText, 'A meaningful synthetic memory');
        } finally {
          await db.query(
            "UPDATE lumical.project_ar_experiences SET preparation_status='READY',target_artifact_id=$2 WHERE project_id=$1",
            [project, prepared.artifact.id],
          );
          // Remove the deliberately unverified fixture so later cases see only
          // genuinely prepared artifacts.
          await db.query('DELETE FROM lumical.ar_target_artifacts WHERE id=$1', [
            corruptId,
          ]);
        }
        return {
          anonymous: 401,
          foreignOwner: 404,
          unknownProject: 404,
          unknownTarget: 404,
          staleRevision: 412,
          unreadyStates: ['PREPARING', 'UNAVAILABLE'],
          corruptReferenceRejected: '23514',
          unverifiedProvenance: 'fail-closed',
        };
      },
    );

    // ---------------------------------------------------------------------
    // P06-04 — incomplete preview, zero Special Dates, and the integrated
    // readiness truth for a genuinely prepared target.
    // ---------------------------------------------------------------------
    const emptyProject = await newProject();
    await case_(
      'P06-04',
      'Empty Months preview, zero Special Dates do not block, and genuine preparation is not reported AR-ready by the integrated query',
      async () => {
        // Incomplete Project: twelve empty Months, no dates, no AR.
        assert.equal(await specialDateCount(emptyProject), 0);
        const preview = await api
          .get(`${base(emptyProject)}/preview`)
          .set('Cookie', owner.cookie)
          .expect(200);
        assert.equal(preview.headers.etag, '"1"');
        assert.equal(preview.body.data.projectVersion, 1);
        assert.equal(preview.body.data.months.length, 12);
        assert(preview.body.data.months.every((month) => month.images.length === 0));
        assert.deepEqual(preview.body.data.specialDates, []);
        assert.equal(preview.body.data.readiness.previewReady, true);
        assert.equal(preview.body.data.readiness.arReady, false);
        assert.equal(preview.body.data.readiness.orderReady, false);
        assert.deepEqual(preview.body.data.readiness.issues.preview, []);
        assert.deepEqual(preview.body.data.readiness.issues.ar, ['AR_SETUP_REQUIRED']);
        assert(
          preview.body.data.readiness.issues.order.every(
            (code) => !/DATE|EVENT|SPECIAL/.test(code),
          ),
        );

        // Genuine prepared Project also has zero Special Dates.
        assert.equal(await specialDateCount(project), 0);
        const readiness = await service.readiness(project, owner.browser);
        assert.equal(readiness.projectVersion, 3);
        assert.equal(readiness.preview.ready, true);
        assert.equal(readiness.ar.preparation, 'VERIFIED');
        assert.deepEqual(readiness.ar.issues, [
          'AR_FALLBACK_UNVERIFIED',
          'AR_MAPPING_REVIEW_REQUIRED',
        ]);
        assert.equal(readiness.ar.ready, false);
        assert.deepEqual(readiness.finalization.issues, [
          'FINALIZATION_AR_REQUIRED',
          'FINALIZATION_REVIEW_REQUIRED',
        ]);
        const publicReadiness = publicPreviewReadiness(readiness);
        assert.deepEqual(publicReadiness.issues.ar, [
          'AR_CONTENT_INVALID',
          'AR_OWNER_CONFIRMATION_REQUIRED',
        ]);
        assert.deepEqual(publicReadiness.issues.order, [
          'AR_REQUIREMENTS_INCOMPLETE',
          'PROJECT_REVIEW_REQUIRED',
        ]);
        assert(
          readiness.finalization.issues.every(
            (code) =>
              code !== 'FINALIZATION_PERSONAL_IMAGE_REQUIRED' &&
              !/DATE|EVENT|SPECIAL/.test(code),
          ),
        );

        // SNAPSHOT-ONLY: the reviewed policy would pass if the P02/P04/P05
        // trusted evidence adapters existed. This is not integrated readiness
        // and is never presented as acceptance.
        const snapshot = await transactions.run(async (context) => {
          const record = await repository.find(owner.id, project, context);
          return readinessRepository.read(record, context);
        });
        const trustedReview = {
          projectId: project,
          ownerId: owner.id,
          projectVersion: snapshot.project.version,
          targetId: snapshot.ar.target.targetId,
        };
        const trusted = {
          ...snapshot,
          ar: {
            ...snapshot.ar,
            mappingReview: trustedReview,
            target: {
              ...snapshot.ar.target,
              proof: {
                ...snapshot.ar.target.proof,
                fallback: {
                  projectId: project,
                  ownerId: owner.id,
                  projectVersion: snapshot.project.version,
                  revealAssetId: snapshot.ar.revealAssetId,
                  revealContentVersion: snapshot.ar.reveal.contentVersion,
                  readableText: snapshot.ar.readableText,
                },
              },
            },
          },
          review: trustedReview,
        };
        const policy = projectReadiness(trusted);
        assert.equal(policy.ar.ready, true);
        assert.equal(policy.finalizationContent.ready, true);
        assert.equal(policy.finalization.ready, true);
        assert.deepEqual(policy.finalization.issues, []);
        assert.deepEqual(publicPreviewReadiness(policy).issues, {
          preview: [],
          ar: [],
          order: [],
        });
        return {
          emptyMonths: 12,
          specialDates: 0,
          previewReady: true,
          genuinePreparation: 'VERIFIED',
          integratedArReady: false,
          integratedIssues: publicReadiness.issues,
          trustedEvidenceSnapshotOnly: {
            arReady: policy.ar.ready,
            finalizationReady: policy.finalization.ready,
            note: 'injected trusted facts; NOT integrated acceptance',
          },
        };
      },
    );

    // ---------------------------------------------------------------------
    // P06-05 — a late compile cannot promote or overwrite a newer revision.
    // ---------------------------------------------------------------------
    await case_(
      'P06-05',
      'Late preparation finishing after a content edit is CANCELLED/AR_SOURCE_STALE and publishes no artifact',
      async () => {
        const racing = await newProject();
        const asset = await mediaFixture(db, owner.id, 'READY', {
          verifiedBytes: targetImage.length,
        });
        await putMonth(racing, 1, asset).expect(200);
        await writeAR(racing, 2, asset).expect(200);
        assert.equal(
          (
            await db.query(
              "SELECT source_revision,preparation_status FROM lumical.project_ar_experiences WHERE project_id=$1",
              [racing],
            )
          ).rows[0].source_revision,
          3,
        );
        const { entered, resume } = blockFetch();
        const processing = worker.runBatch(1, new AbortController().signal);
        try {
          await Promise.race([
            entered.promise,
            processing.then(() => {
              throw new Error('Preparation finished before the barrier.');
            }),
          ]);
          // Invalidating edit while the compiler holds the source outside any
          // transaction; the same root lock orders the late publication.
          await putMonth(racing, 3, asset).expect(200);
        } finally {
          fetchBarrier = undefined;
          resume.release();
        }
        await processing;
        const state = await job(racing, 3);
        assert.deepEqual(state, {
          condition: 'CANCELLED',
          safe_error_code: 'AR_SOURCE_STALE',
          attempts: 1,
        });
        assert.deepEqual(await artifacts(racing), []);
        const config = await db.query(
          "SELECT preparation_status,target_artifact_id,source_revision FROM lumical.project_ar_experiences WHERE project_id=$1",
          [racing],
        );
        assert.deepEqual(config.rows, [
          { preparation_status: 'PREPARING', target_artifact_id: null, source_revision: 3 },
        ]);
        const readiness = await service.readiness(racing, owner.browser);
        assert.equal(readiness.projectVersion, 4);
        assert.equal(readiness.ar.preparation, 'STALE');
        assert.equal(readiness.ar.ready, false);
        const preview = await api
          .get(`${base(racing)}/preview`)
          .set('Cookie', owner.cookie)
          .expect(200);
        assert.equal(preview.body.data.readiness.arReady, false);
        assert(preview.body.data.readiness.issues.ar.includes('AR_PREPARATION_REQUIRED'));
        return {
          job: state,
          artifacts: 0,
          currentRevision: 4,
          preparation: 'STALE',
          publicArReady: false,
        };
      },
    );

    // ---------------------------------------------------------------------
    // P06-06 — re-preparation pins a new immutable artifact; old bytes stay.
    // ---------------------------------------------------------------------
    await case_(
      'P06-06',
      'A newer AR write pins a new artifact; prior reference/bytes remain unchanged and the old target stops resolving',
      async () => {
        const before = await artifacts(project);
        assert.equal(before.length, 1);
        const prior = before[0];
        const priorBytes = Buffer.from(prior.artifact_bytes);
        await writeAR(project, 3, image, 'A revised synthetic memory').expect(200);
        const passes = await runWorker();
        assert(passes >= 1);
        const state = await job(project, 4);
        assert.deepEqual(state, {
          condition: 'COMPLETED',
          safe_error_code: null,
          attempts: 1,
        });
        const after = await artifacts(project);
        assert.equal(after.length, 2);
        assert.equal(await specialDateCount(project), 0);
        const priorAfter = after.find((row) => row.id === prior.id);
        assert.deepEqual(
          {
            reference: priorAfter.artifact_reference,
            sourceRevision: priorAfter.source_revision,
            targetId: priorAfter.target_id,
            bytes: Buffer.from(priorAfter.artifact_bytes),
          },
          {
            reference: prior.artifact_reference,
            sourceRevision: prior.source_revision,
            targetId: prior.target_id,
            bytes: priorBytes,
          },
        );
        const current = after.find((row) => row.id !== prior.id);
        assert.equal(current.source_revision, 4);
        assert.notEqual(current.target_id, prior.target_id);
        assert.equal(current.adapter_metadata.sourceDigest, imageDigest);
        // The old target no longer resolves; the new one does.
        await api
          .get(`${base(project)}/ar/targets/${prior.target_id}/artifact?projectVersion=4`)
          .set('Cookie', owner.cookie)
          .expect(404);
        const currentDownload = await api
          .get(`${base(project)}/ar/targets/${current.target_id}/artifact?projectVersion=4`)
          .set('Cookie', owner.cookie)
          .expect(200);
        assert.equal(
          sha256(bytesOf(currentDownload)),
          sha256(Buffer.from(current.artifact_bytes)),
        );
        const readiness = await service.readiness(project, owner.browser);
        assert.equal(readiness.projectVersion, 4);
        assert.equal(readiness.ar.preparation, 'VERIFIED');
        return {
          artifacts: after.length,
          priorReferenceUnchanged: true,
          priorBytesUnchanged: true,
          priorTargetStillServed: false,
          newRevision: 4,
          newTargetId: current.target_id,
        };
      },
    );

    // ---------------------------------------------------------------------
    // V12 — license/compatibility/runtime-cost gates.
    // ---------------------------------------------------------------------
    await case_(
      'V12',
      'Compiler/dependency licenses, local-only runtime and compatibility limits are recorded',
      async () => {
        const readJson = async (path) =>
          JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
        const dependencies = {
          mindAr: await readJson('../node_modules/mind-ar/package.json'),
          tfjs: await readJson('../node_modules/@tensorflow/tfjs/package.json'),
          sharp: await readJson('../node_modules/sharp/package.json'),
        };
        const licenses = {
          'mind-ar': { version: dependencies.mindAr.version, license: dependencies.mindAr.license },
          '@tensorflow/tfjs': { version: dependencies.tfjs.version, license: dependencies.tfjs.license },
          sharp: { version: dependencies.sharp.version, license: dependencies.sharp.license },
        };
        assert.equal(licenses['mind-ar'].license, 'MIT');
        assert.equal(licenses['@tensorflow/tfjs'].license, 'Apache-2.0');
        assert.equal(licenses.sharp.license, 'Apache-2.0');
        const licenseFiles = {
          'mind-ar': await existsFile('../node_modules/mind-ar/LICENSE'),
          sharp: await existsFile('../node_modules/sharp/LICENSE'),
          '@tensorflow/tfjs': await existsFile(
            '../node_modules/@tensorflow/tfjs/LICENSE',
          ),
        };
        assert.equal(licenseFiles['mind-ar'], true);
        assert.equal(licenseFiles.sharp, true);
        // tfjs ships its Apache-2.0 header in the distributed bundles; the
        // scanner runtime copies MindAR's LICENSE and writes the NOTICE.
        const runtime = await readFile(
          new URL('../../frontend/scripts/prepare-ar-runtime.mjs', import.meta.url),
          'utf8',
        );
        assert.match(runtime, /LICEN[CS]E/i);
        assert.match(runtime, /NOTICE/i);
        const manifests = await Promise.all(
          ['../package.json', '../../frontend/package.json'].map(readJson),
        );
        const names = manifests.flatMap((manifest) => [
          ...Object.keys(manifest.dependencies ?? {}),
          ...Object.keys(manifest.devDependencies ?? {}),
        ]);
        const paid = names.filter((name) =>
          /zappar|8thwall|vuforia|wikitude|onirix|webar-sdk/i.test(name),
        );
        assert.deepEqual(paid, []);
        return {
          licenses,
          licenseFiles,
          scannerRuntimeCopiesLicenseAndNotice: true,
          paidArSdkOrService: 'none',
          compile: {
            engine: 'node worker_threads, maxOldGenerationSizeMb 256',
            nodes: 'local CPU only (tfjs cpu backend)',
            networkProviders: 'none',
            artifactBytes: prepared.bytes.length,
            compileMs: prepared.compileMs,
          },
          compatibility:
            'MindAR 1.2.5 target format pinned to compiler identity in adapter metadata; compiler upgrades require fixture retest',
        };
      },
    );
  } finally {
    if (app) await app.close();
    await db.end();
  }
});

async function existsFile(relative) {
  try {
    await readFile(new URL(relative, import.meta.url));
    return true;
  } catch {
    return false;
  }
}

const summary = {
  environment: facts.environment,
  preparation: facts.preparation,
  cases: results,
  gates: {
    V08: 'PASS — source/artifact SHA-256, pinned revision, immutable reference, stale/late publication blocked',
    V12: 'PASS — MIT/Apache-2.0 local compiler, license/notice shipped, no paid AR SDK or runtime service',
    V10: 'NOT EXECUTED — requires a named human reviewer other than the implementer; procedure text or an automated rerun does not count',
    T16_T17: 'NOT EXECUTED — requires a real mobile device/browser camera session over HTTPS',
  },
  blockers: [
    'Integrated readiness still reports arReady/orderReady false for a genuine READY artifact because PrismaReadinessRepository supplies fallback/mappingReview/review = null; the P02/P04/P05 trusted evidence adapters are not implemented.',
    'GET /api/v1/projects/{id}/readiness returns 404: the readiness DTO/route decision (I08-P01 D1) is not approved.',
    'V10 independent human reproduction and T16/T17 real-device recognition have no execution evidence in this environment.',
  ],
};

if (process.argv.includes('--json')) {
  const path = fileURLToPath(
    new URL('../../evidence/I08-P06-acceptance-run.json', import.meta.url),
  );
  await writeFile(path, `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`Evidence written to ${path}`);
}

console.log(
  `RESULT: ${results.filter((r) => r.status === 'PASS').length}/${results.length} proof cases passed. ` +
    'V08 PASS, V12 PASS, V10/T16-T17 NOT EXECUTED. I08-P06 remains BLOCKED for acceptance.',
);
