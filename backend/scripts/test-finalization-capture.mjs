import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { cp, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import pg from 'pg';
import { withDisposablePostgres } from './disposable-postgres.mjs';
import { runFinalizationIntentCases } from '../test/database/finalization-intent-cases.mjs';
import {
  artifactFixture,
  mediaFixture,
  orderFixture,
  projectFixture,
} from '../test/database/fixtures.mjs';
import { PrismaDatabase } from '../dist/platform/database/infrastructure/prisma-database.js';
import { PrismaTransactions } from '../dist/platform/database/infrastructure/prisma-transactions.js';
import { ProjectOwnerService } from '../dist/modules/calendar-projects/application/project-owner.js';
import { PrismaProjectRepository } from '../dist/modules/calendar-projects/infrastructure/prisma-project.js';
import { PrismaReadinessRepository } from '../dist/modules/calendar-projects/infrastructure/prisma-readiness.js';
import { PrismaFinalizationCapture } from '../dist/modules/calendar-projects/infrastructure/prisma-finalization-capture.js';
import { PrismaMediaCleanup } from '../dist/modules/media/infrastructure/prisma-media-cleanup.js';
import {
  MINDAR_COMPILER,
  SOURCE_TRANSFORM,
} from '../dist/modules/calendar-projects/infrastructure/mindar-compiler.js';
import { arMappingFingerprint } from '../dist/modules/calendar-projects/infrastructure/ar-mapping-fingerprint.js';

const execute = promisify(execFile);
const hash = (data) => createHash('sha256').update(data).digest('hex');
const layout = {
  version: 1,
  type: 'PHOTO_FOCUS',
  monthCount: 12,
  maxImagesPerMonth: 4,
};
const baseline = {
  nameVi: 'Mẫu',
  nameEn: 'Original template',
  style: layout,
  presetId: 'neutral',
  unitPriceMinor: 1450,
};
const bytes = Buffer.from('synthetic artifact for PostgreSQL verification');
const preparedAt = new Date('2026-11-29T00:00:00.000Z');
const confirmedAt = new Date('2026-11-29T00:01:00.000Z');
const backend = fileURLToPath(new URL('../', import.meta.url));
const migrations = new URL('../prisma/migrations/', import.meta.url);
const finalMigration = '20261201000100_shareable_calendar_versions';
const dbCode = (error) =>
  error.meta?.driverAdapterError?.cause?.originalCode ??
  error.meta?.code ??
  error.code;
const unavailable = { code: 'MEDIA_UNAVAILABLE' };

async function connect(connectionString) {
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 2000,
  });
  await client.connect();
  return client;
}

async function account(db) {
  const id = randomUUID();
  await db.query(
    `INSERT INTO lumical.users(id,normalized_email,password_hash,updated_at)
    VALUES($1,$2,'TEST_ONLY',now())`,
    [id, `${id}@example.invalid`],
  );
  return { id, kind: 'account', role: 'USER', accountStatus: 'ACTIVE' };
}

async function template(db) {
  const id = randomUUID();
  const revision = randomUUID();
  await db.query(
    "INSERT INTO lumical.templates(id,category,updated_at) VALUES($1,'GENERAL',now())",
    [id],
  );
  await db.query(
    `INSERT INTO lumical.template_revisions(id,template_id,revision,name_vi,name_en,description_vi,
    description_en,layout_definition,style_presets,unit_price_minor,published_at)
    VALUES($1,$2,1,'Mẫu','Original template','Fixture','Fixture',$3,$4,1450,now())`,
    [
      revision,
      id,
      layout,
      JSON.stringify([{ id: 'neutral', nameVi: 'Cơ bản', nameEn: 'Neutral' }]),
    ],
  );
  return { id, revision };
}

async function currentGraph(
  db,
  owner,
  revision,
  { secondaryStatus = 'READY', displayCount = 2 } = {},
) {
  const projectId = await projectFixture(db, owner.id, revision, baseline);
  await db.query(
    `INSERT INTO lumical.calendar_months(id,project_id,month_number,caption)
    SELECT gen_random_uuid(),$1,n,CASE WHEN n=1 THEN 'Original caption' END FROM generate_series(1,12)n`,
    [projectId],
  );
  const source = await mediaFixture(db, owner.id, 'READY');
  const reveal = await mediaFixture(db, owner.id, 'READY');
  const secondary = await mediaFixture(db, owner.id, secondaryStatus);
  const displayed = [source, secondary, source, source].slice(0, displayCount);
  for (const [position, asset] of displayed.entries()) {
    await db.query(
      `INSERT INTO lumical.project_month_media(id,project_id,owner_id,month_id,asset_id,position,alt_text)
      SELECT gen_random_uuid(),project_id,$2,id,$3,$4,'Original photo'
      FROM lumical.calendar_months WHERE project_id=$1 AND month_number=1`,
      [projectId, owner.id, asset, position],
    );
  }
  const evidence = (assetId) => ({
    assetId,
    ownerId: owner.id,
    contentVersion: 1,
    sourceStorageReference: `test-only:${assetId}`,
    storageKey: `synthetic-retained/${assetId}`,
    storageGeneration: 'generation-1',
    sourceContentHash: hash(assetId),
    contentHash: hash(assetId),
    byteLength: 42,
    mimeType: 'image/png',
  });
  const artifactId = randomUUID();
  const targetId = randomUUID();
  const sourceDigest = hash(source);
  const pixelDigest = hash('synthetic compiler raster');
  const artifactDigest = hash(bytes);
  const readableText = 'Original fallback';
  const mapping = arMappingFingerprint(artifactId, targetId, {
    artifactDigest,
    sourceDigest,
    fallback: {
      projectId,
      ownerId: owner.id,
      projectVersion: 1,
      revealAssetId: reveal,
      revealContentVersion: 1,
      readableText,
    },
  });
  await db.query(
    `INSERT INTO lumical.ar_target_artifacts(id,project_id,owner_id,source_revision,target_id,status,
    artifact_reference,artifact_bytes,adapter_metadata,prepared_at)
    VALUES($1,$2,$3,1,$4,'READY',$5,$6,$7,$8)`,
    [
      artifactId,
      projectId,
      owner.id,
      targetId,
      `db:ar:${artifactId}:${artifactDigest}`,
      bytes,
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
      preparedAt,
    ],
  );
  await db.query(
    `INSERT INTO lumical.project_ar_experiences(id,project_id,owner_id,month_number,reveal_asset_id,readable_text,
    source_revision,preparation_status,target_artifact_id,reveal_content_version,mapping_confirmation_digest,mapping_confirmed_at)
    VALUES(gen_random_uuid(),$1,$2,1,$3,$4,1,'READY',$5,1,$6,$7)`,
    [
      projectId,
      owner.id,
      reveal,
      readableText,
      artifactId,
      mapping,
      confirmedAt,
    ],
  );
  const request = {
    projectId,
    ifMatch: '"1"',
    reviewedProjectVersion: 1,
    retainedMedia: [...new Set([...displayed, reveal])].map(evidence),
  };
  return { projectId, source, reveal, secondary, request, evidence };
}

async function seedCommerce(db, owner, revision) {
  const project = await projectFixture(db, owner.id, revision, baseline);
  const order = await orderFixture(db, project, owner.id);
  const artifact = await artifactFixture(db, project, owner.id, 'READY');
  const asset = await mediaFixture(db, owner.id, 'READY');
  const version = randomUUID();
  const reveal = randomUUID();
  await db.query(
    `INSERT INTO lumical.order_calendar_versions(id,order_id,owner_id,project_id,source_project_revision,
    year,title,dedication,template_revision_id,template_name_vi,template_name_en,style_definition)
    VALUES($1,$2,$3,$4,1,2027,'Commerce fixture','Dedication',$5,'Mẫu','Template','{}')`,
    [version, order, owner.id, project, revision],
  );
  await db.query(
    `INSERT INTO lumical.order_month_snapshots(id,version_id,month_number,layout)
    VALUES (gen_random_uuid(),$1,1,'{}')`,
    [version],
  );
  await db.query(
    `INSERT INTO lumical.order_special_date_snapshots(id,version_id,event_date,title)
    VALUES(gen_random_uuid(),$1,'2027-02-28','Fixture')`,
    [version],
  );
  await db.query(
    `INSERT INTO lumical.order_media_references(id,version_id,owner_id,project_id,asset_id,purpose,accessible_text)
    VALUES($1,$2,$3,$4,$5,'AR_REVEAL','Fixture')`,
    [reveal, version, owner.id, project, asset],
  );
  await db.query(
    `INSERT INTO lumical.order_ar_snapshots(id,version_id,owner_id,project_id,
    target_artifact_id,reveal_reference_id,readable_text,fallback_representation)
    VALUES(gen_random_uuid(),$1,$2,$3,$4,$5,'Fixture','{}')`,
    [version, owner.id, project, artifact, reveal],
  );
  return async () =>
    (
      await db.query(
        `SELECT
    (SELECT to_jsonb(o) FROM lumical.orders o WHERE id=$1) AS "order",
    (SELECT to_jsonb(c) FROM lumical.checkout_intents c JOIN lumical.orders o ON o.checkout_intent_id=c.id WHERE o.id=$1) AS checkout,
    (SELECT to_jsonb(v) FROM lumical.order_calendar_versions v WHERE id=$2) AS version,
    (SELECT to_jsonb(m) FROM lumical.order_month_snapshots m WHERE version_id=$2) AS month,
    (SELECT to_jsonb(d) FROM lumical.order_special_date_snapshots d WHERE version_id=$2) AS date,
    (SELECT to_jsonb(r) FROM lumical.order_media_references r WHERE version_id=$2) AS pin,
    (SELECT to_jsonb(a) FROM lumical.order_ar_snapshots a WHERE version_id=$2) AS ar`,
        [order, version],
      )
    ).rows[0];
}

async function observeBlock(observer, blockerPid) {
  for (let i = 0; i < 75; i++) {
    const result = await observer.query(
      `SELECT pid FROM pg_stat_activity
      WHERE $1::integer = ANY(pg_blocking_pids(pid)) AND datname=current_database()`,
      [blockerPid],
    );
    if (result.rowCount) return;
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  assert.fail(
    'Expected a PostgreSQL lock wait before releasing the winning transaction',
  );
}

async function snapshot(db, id) {
  return (
    await db.query(
      `SELECT
    (SELECT to_jsonb(v) - 'capture_transaction' FROM lumical.shareable_calendar_versions v WHERE id=$1) AS root,
    (SELECT jsonb_agg(to_jsonb(m) ORDER BY month_number) FROM lumical.shareable_month_snapshots m WHERE version_id=$1) AS months,
    (SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY id),'[]') FROM lumical.shareable_special_date_snapshots d WHERE version_id=$1) AS dates,
    (SELECT jsonb_agg(to_jsonb(r) ORDER BY purpose,month_number,position) FROM lumical.shareable_media_references r WHERE version_id=$1) AS pins,
    (SELECT to_jsonb(a) FROM lumical.shareable_ar_snapshots a WHERE version_id=$1) AS ar,
    (SELECT to_jsonb(i) FROM lumical.finalization_intents i WHERE version_id=$1) AS intent`,
      [id],
    )
  ).rows[0];
}

await withDisposablePostgres(async ({ url }) => {
  const name = 'lumical_i01_blank';
  const migrationUrl = url('migration', name);
  const runtimeUrl = url('runtime', name);
  const migration = await connect(migrationUrl);
  const db = await connect(runtimeUrl);
  const blocker = await connect(runtimeUrl);
  const observer = await connect(url('bootstrap', name));
  process.env.DATABASE_URL = runtimeUrl;
  const database = new PrismaDatabase();
  let legacy, legacyDatabase;
  const transactions = new PrismaTransactions(database);
  const readiness = new PrismaReadinessRepository(transactions);
  const projects = new PrismaProjectRepository(transactions, readiness);
  const capture = new PrismaFinalizationCapture(transactions, projects);
  const cleanup = new PrismaMediaCleanup(transactions);
  const parallelTransactions = new PrismaTransactions(database);
  const parallelProjects = new PrismaProjectRepository(
    parallelTransactions,
    new PrismaReadinessRepository(parallelTransactions),
  );
  const parallelCapture = new PrismaFinalizationCapture(
    parallelTransactions,
    parallelProjects,
  );

  function persist(owner, request, during) {
    return transactions.run(async (context) => {
      const receipt = await capture.capture(owner, request, context);
      if (during) await during(receipt, transactions.clientFor(context));
      return receipt;
    });
  }

  async function retry(work) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await work();
      } catch (error) {
        const code = dbCode(error);
        // A race may require a whole-transaction Serializable retry. Deadlock
        // is deliberately excluded so this suite cannot hide one.
        if (attempt >= 2 || !['40001', 'P2034'].includes(code)) throw error;
      }
    }
  }

  async function rawWins(hold, race, expected) {
    await blocker.query('BEGIN');
    try {
      await hold(blocker);
      const pending = assert.rejects(retry(race), expected);
      void pending.catch(() => {});
      await observeBlock(observer, blocker.processID);
      await blocker.query('COMMIT');
      await pending;
    } finally {
      await blocker.query('ROLLBACK');
    }
  }

  try {
    // Install the complete pre-change schema using the real migration role.
    // Then compare a pre-existing Commerce graph across the new deployment.
    const temporary = await mkdtemp(
      path.join(tmpdir(), 'lumical-cr-s02-upgrade-'),
    );
    const previousMigrations = path.join(temporary, 'migrations');
    const config = path.join(temporary, 'prisma.config.ts');
    const runMigration = async (args) => {
      const { stdout } = await execute(process.execPath, args, {
        cwd: backend,
        env: { ...process.env, MIGRATION_DATABASE_URL: migrationUrl },
      });
      assert.match(stdout, /All migrations have been successfully applied/);
    };
    try {
      for (const entry of await readdir(migrations, { withFileTypes: true })) {
        if (entry.isDirectory() && entry.name >= finalMigration) continue;
        await cp(
          new URL(entry.name, migrations),
          path.join(previousMigrations, entry.name),
          { recursive: true },
        );
      }
      await writeFile(
        config,
        `export default {schema:${JSON.stringify(path.join(backend, 'prisma/schema.prisma'))},
        migrations:{path:${JSON.stringify(previousMigrations)}}, datasource:{url:process.env.MIGRATION_DATABASE_URL}};`,
      );
      await runMigration([
        path.join(backend, 'node_modules/prisma/build/index.js'),
        'migrate',
        'deploy',
        '--config',
        config,
      ]);
    } finally {
      assert.equal(
        path.dirname(path.resolve(temporary)),
        path.resolve(tmpdir()),
      );
      assert.ok(path.basename(temporary).startsWith('lumical-cr-s02-upgrade-'));
      await rm(temporary, { recursive: true });
    }
    const owner = await account(db);
    const other = await account(db);
    const { id: templateId, revision } = await template(db);
    const orderHistory = await seedCommerce(db, owner, revision);
    const before = await orderHistory();
    await runMigration(['scripts/prisma.mjs', 'migrate', 'deploy']);
    if (process.env.CR_S02_LEGACY_DIST) {
      const loadLegacy = (relative) =>
        import(
          pathToFileURL(path.join(process.env.CR_S02_LEGACY_DIST, relative))
            .href
        );
      const [
        { PrismaDatabase: LegacyDatabase },
        { PrismaTransactions: LegacyTransactions },
        { PrismaProjectRepository: LegacyProjects },
        { PrismaReadinessRepository: LegacyReadiness },
        { PrismaMediaCleanup: LegacyCleanup },
      ] = await Promise.all([
        loadLegacy('platform/database/infrastructure/prisma-database.js'),
        loadLegacy('platform/database/infrastructure/prisma-transactions.js'),
        loadLegacy(
          'modules/calendar-projects/infrastructure/prisma-project.js',
        ),
        loadLegacy(
          'modules/calendar-projects/infrastructure/prisma-readiness.js',
        ),
        loadLegacy('modules/media/infrastructure/prisma-media-cleanup.js'),
      ]);
      legacyDatabase = new LegacyDatabase();
      const context = new LegacyTransactions(legacyDatabase);
      legacy = {
        transactions: context,
        projects: new LegacyProjects(context, new LegacyReadiness(context)),
        cleanup: new LegacyCleanup(context),
      };
      assert.equal(await legacyDatabase.isReady(), true);
    }
    assert.deepEqual(await orderHistory(), before);
    assert.equal(
      (await db.query('SELECT current_user')).rows[0].current_user,
      'lumical_runtime',
    );
    const empty = await db.query(
      'SELECT count(*) AS count FROM lumical.shareable_calendar_versions',
    );
    assert.equal(empty.rows[0].count, '0');
    console.log(
      'PASS: pre-change schema and Commerce fixture survive the additive SQL upgrade',
    );

    const fixture = await currentGraph(db, owner, revision, {
      displayCount: 4,
    });
    const { projectId, request } = fixture;
    const reject = (input, error) =>
      assert.rejects(persist(owner, { ...request, ...input }), error);
    await reject(
      { ifMatch: '"2"', reviewedProjectVersion: 2 },
      { code: 'VERSION_CONFLICT' },
    );
    await reject({ reviewedProjectVersion: 2 }, { code: 'VALIDATION_FAILED' });
    await reject({ retainedMedia: [] }, unavailable);
    await reject(
      {
        retainedMedia: request.retainedMedia.map((media) =>
          media.assetId === fixture.source
            ? {
                ...media,
                sourceContentHash: hash('different source'),
                contentHash: hash('different source'),
              }
            : media,
        ),
      },
      { code: 'CONFLICT' },
    );
    await reject(
      {
        retainedMedia: request.retainedMedia.map((media) =>
          media.assetId === fixture.secondary
            ? { ...media, storageGeneration: '' }
            : media,
        ),
      },
      unavailable,
    );
    await assert.rejects(persist(other, request), { code: 'NOT_FOUND' });
    const pending = await currentGraph(db, owner, revision, {
      secondaryStatus: 'PENDING',
    });
    await assert.rejects(persist(owner, pending.request), unavailable);

    // An integrity fixture can bypass FKs only on the disposable bootstrap
    // connection. Restore normal FK/trigger execution before attempting capture.
    const corrupt = await currentGraph(db, owner, revision);
    await observer.query("SET session_replication_role='replica'");
    try {
      await observer.query(
        'UPDATE lumical.project_month_media SET asset_id=$2 WHERE project_id=$1 AND position=1',
        [corrupt.projectId, randomUUID()],
      );
    } finally {
      await observer.query("SET session_replication_role='origin'");
    }
    await assert.rejects(persist(owner, corrupt.request), unavailable);
    const stale = await currentGraph(db, owner, revision);
    await db.query(
      'UPDATE lumical.calendar_projects SET version=2 WHERE id=$1',
      [stale.projectId],
    );
    await assert.rejects(
      persist(owner, {
        ...stale.request,
        ifMatch: '"2"',
        reviewedProjectVersion: 2,
      }),
      { code: 'CONFLICT' },
    );
    console.log(
      'PASS: stale review, stale preparation, wrong owner and incomplete or mismatched byte evidence fail closed',
    );

    const checkpoints = [
      ['after_root', 'shareable_month_snapshots'],
      ['after_children', 'shareable_media_references'],
      ['after_pins', 'shareable_ar_snapshots'],
    ];
    await migration.query(`CREATE FUNCTION lumical.test_capture_failure() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF current_setting('lumical.test_capture_failure', true) = TG_ARGV[0] THEN
        RAISE EXCEPTION 'intentional capture fault';
      END IF; RETURN NEW; END $$`);
    for (const [stage, table] of checkpoints) {
      await migration.query(`CREATE TRIGGER zz_test_capture_failure BEFORE INSERT ON lumical.${table}
        FOR EACH ROW EXECUTE FUNCTION lumical.test_capture_failure('${stage}')`);
      await assert.rejects(
        transactions.run(async (context) => {
          const client = transactions.clientFor(context);
          await client.$queryRaw`SELECT set_config('lumical.test_capture_failure', ${stage}, true)`;
          await capture.capture(owner, request, context);
        }),
        (error) =>
          dbCode(error) === 'P0001' ||
          /intentional capture fault/.test(String(error)),
      );
    }
    await assert.rejects(
      persist(owner, request, () => {
        throw Error('intentional before commit');
      }),
      /intentional before commit/,
    );
    for (const table of [
      'shareable_calendar_versions',
      'finalization_sequences',
      'shareable_month_snapshots',
      'shareable_special_date_snapshots',
      'shareable_media_references',
      'shareable_ar_snapshots',
      'finalization_intents',
    ]) {
      assert.equal(
        (
          await db.query(
            `SELECT count(*) FROM lumical.${table} WHERE project_id=$1`,
            [projectId],
          )
        ).rows[0].count,
        '0',
      );
    }
    const first = await persist(owner, {
      ...request,
      intent: { keyDigest: hash('key'), requestDigest: hash('request') },
    });
    assert.equal(first.versionNumber, 1);
    const historical = await snapshot(db, first.id);
    assert.equal(historical.months.length, 12);
    assert.equal(historical.months[0].caption, 'Original caption');
    assert.deepEqual(historical.dates, []);
    assert.equal(
      historical.pins.filter(({ purpose }) => purpose === 'MONTH_IMAGE').length,
      4,
    );
    assert.equal(
      historical.pins.filter(({ purpose }) => purpose === 'AR_REVEAL').length,
      1,
    );
    assert.equal(historical.ar.artifact_digest, hash(bytes));
    assert.equal(historical.ar.artifact_bytes, '\\x' + bytes.toString('hex'));
    assert.equal(historical.intent.version_id, first.id);
    assert.equal(historical.root.style_preset.name.en, 'Neutral');
    console.log(
      'PASS: four rollback checkpoints leave no graph or consumed ordinal; successful capture stores exact snapshot and receipt',
    );

    await assert.rejects(
      db.query(
        "INSERT INTO lumical.shareable_special_date_snapshots VALUES(gen_random_uuid(),$1,$2,$3,'2027-01-01','late',NULL)",
        [first.id, projectId, owner.id],
      ),
      { code: '23514' },
    );
    for (const table of [
      'shareable_calendar_versions',
      'shareable_month_snapshots',
      'shareable_special_date_snapshots',
      'shareable_media_references',
      'shareable_ar_snapshots',
      'finalization_intents',
    ]) {
      const column =
        table === 'shareable_calendar_versions' ? 'id' : 'version_id';
      await assert.rejects(
        db.query(
          `UPDATE lumical.${table} SET ${column}=${column} WHERE ${column}=$1`,
          [first.id],
        ),
        { code: '42501' },
      );
      await assert.rejects(
        db.query(`DELETE FROM lumical.${table} WHERE ${column}=$1`, [first.id]),
        { code: '42501' },
      );
      await assert.rejects(db.query(`TRUNCATE lumical.${table}`), {
        code: '42501',
      });
    }
    await assert.rejects(
      migration.query(
        'DELETE FROM lumical.shareable_calendar_versions WHERE id=$1',
        [first.id],
      ),
      { code: '23503' },
    );
    await assert.rejects(
      db.query('DELETE FROM lumical.calendar_projects WHERE id=$1', [
        projectId,
      ]),
      { code: '23503' },
    );
    console.log(
      'PASS: runtime UPDATE/DELETE/TRUNCATE and late graph extension denied; restrictive FKs protect parents',
    );

    const duplicateIntent = {
      ...request,
      intent: { keyDigest: hash('key'), requestDigest: hash('request') },
    };
    await assert.rejects(persist(owner, duplicateIntent), { code: 'P2002' });

    // Observe the second transaction blocked on the real runtime connection.
    let simultaneous;
    const ordinals = await persist(owner, request, async (one, client) => {
      const [{ pid }] = await client.$queryRaw`SELECT pg_backend_pid() AS pid`;
      simultaneous = retry(() =>
        parallelTransactions.run((context) =>
          parallelCapture.capture(owner, request, context),
        ),
      );
      void simultaneous.catch(() => {});
      await observeBlock(observer, pid);
      assert.equal(one.versionNumber, 2);
    });
    assert.equal(ordinals.versionNumber, 2);
    const third = await simultaneous;
    assert.equal(third.sourceProjectRevision, 1);
    assert.equal(third.versionNumber, 3);
    assert.notEqual(third.id, first.id);
    console.log(
      'PASS: two independent same-revision captures serialize with distinct IDs and consecutive ordinals',
    );

    const edit = await currentGraph(db, owner, revision);
    await rawWins(
      (client) =>
        client.query(
          "UPDATE lumical.calendar_projects SET version=2,title='New title' WHERE id=$1",
          [edit.projectId],
        ),
      () => persist(owner, edit.request),
      { code: 'VERSION_CONFLICT' },
    );
    const remove = await currentGraph(db, owner, revision);
    await rawWins(
      async (client) => {
        await client.query(
          'SELECT id FROM lumical.calendar_projects WHERE id=$1 FOR UPDATE',
          [remove.projectId],
        );
        for (const table of [
          'project_ar_experiences',
          'ar_target_artifacts',
          'project_month_media',
          'special_dates',
          'calendar_months',
        ])
          await client.query(
            `DELETE FROM lumical.${table} WHERE project_id=$1`,
            [remove.projectId],
          );
        await client.query(
          'DELETE FROM lumical.calendar_projects WHERE id=$1',
          [remove.projectId],
        );
      },
      () => persist(owner, remove.request),
      { code: 'NOT_FOUND' },
    );
    const publication = await currentGraph(db, owner, revision);
    await rawWins(
      async (client) => {
        await client.query(
          'SELECT id FROM lumical.calendar_projects WHERE id=$1 FOR UPDATE',
          [publication.projectId],
        );
        await client.query(
          `UPDATE lumical.project_ar_experiences SET preparation_status='PREPARING',target_artifact_id=NULL,
        mapping_confirmation_digest=NULL,mapping_confirmed_at=NULL WHERE project_id=$1`,
          [publication.projectId],
        );
      },
      () => persist(owner, publication.request),
      { code: 'CONFLICT' },
    );
    await assert.rejects(
      transactions.run(async (context) => {
        await projects.lock(owner.id, projectId, context);
        await projects.remove(owner.id, projectId, context);
      }),
      { code: 'CONFLICT' },
    );
    console.log(
      'PASS: edit-first, hard-delete-first and conflicting AR pointer publication block stale capture; retained v1 blocks repository delete',
    );

    const ordered = await currentGraph(db, owner, revision);
    await persist(owner, ordered.request);
    await orderFixture(db, ordered.projectId, owner.id);
    const projectService = new ProjectOwnerService(
      {
        withActiveAccount: (_auth, _mutation, work) =>
          transactions.run((context) => work(owner, context)),
      },
      { now: () => confirmedAt },
      projects,
      undefined,
      undefined,
      readiness,
    );
    await assert.rejects(
      projectService.remove(ordered.projectId, { confirmed: true }, '"1"', {}),
      { code: 'PROJECT_HAS_ORDERS' },
    );
    const capturedBeforeDelete = await currentGraph(db, owner, revision);
    let blockedDelete;
    await persist(
      owner,
      capturedBeforeDelete.request,
      async (_receipt, client) => {
        const [{ pid }] =
          await client.$queryRaw`SELECT pg_backend_pid() AS pid`;
        blockedDelete = assert.rejects(
          retry(() =>
            parallelTransactions.run(async (context) => {
              await parallelProjects.lock(
                owner.id,
                capturedBeforeDelete.projectId,
                context,
              );
              await parallelProjects.remove(
                owner.id,
                capturedBeforeDelete.projectId,
                context,
              );
            }),
          ),
          { code: 'CONFLICT' },
        );
        void blockedDelete.catch(() => {});
        await observeBlock(observer, pid);
      },
    );
    await blockedDelete;

    const privateOwner = await account(db);
    const suspended = await currentGraph(db, privateOwner, revision);
    await rawWins(
      (client) =>
        client.query(
          "UPDATE lumical.users SET status='DISABLED',version=2 WHERE id=$1",
          [privateOwner.id],
        ),
      () => persist(privateOwner, suspended.request),
      { code: 'UNAUTHENTICATED' },
    );
    console.log(
      'PASS: capture-first delete waits and sees retained history, and disable-first capture sees the inactive account',
    );

    // Exercise the SQL fence without live Project associations, which also
    // prevent a purge. The application capture above pins saved images only.
    function extraPin(receipt, client, proof, overrides = {}) {
      const { sourceContentHash, ...data } = proof;
      assert.equal(sourceContentHash, data.contentHash);
      return client.shareableMediaReference.create({
        data: {
          ...data,
          versionId: receipt.id,
          projectId: receipt.projectId,
          ownerId: owner.id,
          purpose: 'MONTH_IMAGE',
          category: 'IMAGE',
          monthNumber: 2,
          position: 0,
          altText: 'Fixture pin',
          ...overrides,
        },
        select: { id: true },
      });
    }
    async function legacyFence(client, assetId) {
      await client.query(
        "UPDATE lumical.media_assets SET status='UNAVAILABLE',deleted_at=now() WHERE id=$1",
        [assetId],
      );
      return client.query(
        `INSERT INTO lumical.job_records(id,kind,object_id,operation_identity,condition,due_at,updated_at)
        VALUES(gen_random_uuid(),'MEDIA_DELETE',$1::uuid,'MEDIA_DELETE:'||$1::text,'PENDING',now(),now())`,
        [assetId],
      );
    }
    const pinFirst = await currentGraph(db, owner, revision);
    const pinFirstAsset = await mediaFixture(db, owner.id, 'READY');
    let legacyAttempt;
    await blocker.query('BEGIN');
    await persist(owner, pinFirst.request, async (receipt, client) => {
      await extraPin(receipt, client, pinFirst.evidence(pinFirstAsset));
      const [{ pid }] = await client.$queryRaw`SELECT pg_backend_pid() AS pid`;
      legacyAttempt = assert.rejects(legacyFence(blocker, pinFirstAsset), {
        code: '23514',
      });
      void legacyAttempt.catch(() => {});
      await observeBlock(observer, pid);
    });
    await legacyAttempt;
    await blocker.query('ROLLBACK');
    assert.equal(
      await transactions.run((context) =>
        cleanup.request(pinFirstAsset, owner.id, new Date(), context),
      ),
      'RETAINED',
    );

    const fenceFirst = await currentGraph(db, owner, revision);
    const fencedAsset = await mediaFixture(db, owner.id, 'READY');
    const takesPin = () =>
      persist(owner, fenceFirst.request, (receipt, client) =>
        extraPin(receipt, client, fenceFirst.evidence(fencedAsset)),
      );
    const checkSql = (code, reason) => (error) => {
      const detail = JSON.stringify(error.meta ?? {}) + String(error);
      return dbCode(error) === code || detail.includes(reason);
    };
    await rawWins(
      (client) => legacyFence(client, fencedAsset),
      takesPin,
      checkSql('23514', 'Media unavailable for snapshot pin'),
    );
    const claim = await cleanup.claim(new Date());
    assert.equal(claim.target.binding.assetId, fencedAsset);
    assert.equal(await cleanup.canPurge(claim, new Date()), true);
    assert.equal(
      await cleanup.canPurge({ ...claim, token: randomUUID() }, new Date()),
      false,
    );
    await assert.rejects(
      takesPin(),
      checkSql('23514', 'Media unavailable for snapshot pin'),
    );
    await cleanup.finish(claim, 'DEFER_UNCONFIRMED', new Date());
    assert.equal(
      (
        await db.query(
          'SELECT safe_error_code FROM lumical.job_records WHERE id=$1',
          [claim.id],
        )
      ).rows[0].safe_error_code,
      'MEDIA_DELETE_UNCONFIRMED',
    );
    await assert.rejects(
      db.query('DELETE FROM lumical.job_records WHERE id=$1', [claim.id]),
      { code: '23514' },
    );
    console.log(
      'PASS: synchronized old cleanup fence versus new pin in both orders, lease recheck and uncertain deletion reconciliation',
    );

    const invalid = await currentGraph(db, owner, revision);
    const spare = await mediaFixture(db, owner.id, 'READY');
    const foreignAsset = await mediaFixture(db, other.id, 'READY');
    for (const [proof, fields, reason] of [
      [invalid.evidence(spare), { position: 4 }, 'shareable_media_facts_check'],
      [
        invalid.evidence(spare),
        { monthNumber: 13 },
        'shareable_media_facts_check',
      ],
      [
        invalid.evidence(spare),
        { monthNumber: 1 },
        'shareable_media_month_position_key',
      ],
      [
        invalid.evidence(foreignAsset),
        {},
        'Media unavailable for snapshot pin',
      ],
    ]) {
      await assert.rejects(
        persist(owner, invalid.request, (receipt, client) =>
          extraPin(receipt, client, proof, fields),
        ),
        (error) =>
          ['23514', 'P2002'].includes(dbCode(error)) ||
          String(error).includes(reason),
      );
    }
    await migration.query(`CREATE FUNCTION lumical.test_wrong_shareable_reveal() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.reveal_reference_id := NEW.source_reference_id; RETURN NEW; END $$;
      CREATE TRIGGER zz_test_wrong_shareable_reveal BEFORE INSERT ON lumical.shareable_ar_snapshots
      FOR EACH ROW EXECUTE FUNCTION lumical.test_wrong_shareable_reveal()`);
    await assert.rejects(
      persist(owner, invalid.request),
      (error) =>
        ['23503', 'P2003'].includes(dbCode(error)) ||
        String(error).includes('shareable_ar_reveal_fkey'),
    );
    await migration.query(
      'DROP TRIGGER zz_test_wrong_shareable_reveal ON lumical.shareable_ar_snapshots',
    );

    await blocker.query('BEGIN');
    try {
      await blocker.query(
        `INSERT INTO lumical.finalization_sequences(project_id,owner_id,last_version_number)
        VALUES($1,$2,1)`,
        [invalid.projectId, owner.id],
      );
      await blocker.query(
        `INSERT INTO lumical.shareable_calendar_versions(id,project_id,owner_id,
        source_project_revision,reviewed_project_version,version_number,snapshot_format_version,
        title,year,recipient_name,template_id,template_revision_id,template_revision_number,template_name_vi,template_name_en,layout,style_preset)
        SELECT gen_random_uuid(),p.id,p.owner_id,p.version,p.version,1,1,p.title,p.year,p.recipient_name,t.template_id,
          t.id,t.revision,p.baseline_name_vi,p.baseline_name_en,p.baseline_style,'{}'
        FROM lumical.calendar_projects p JOIN lumical.template_revisions t ON t.id=p.template_revision_id
        WHERE p.id=$1`,
        [invalid.projectId],
      );
      await assert.rejects(blocker.query('COMMIT'), {
        code: '23514',
        message: 'Snapshot requires twelve Months and one AR mapping',
      });
    } finally {
      await blocker.query('ROLLBACK');
    }
    const dated = await currentGraph(db, owner, revision);
    await migration.query(
      'UPDATE lumical.calendar_projects SET year=2028 WHERE id=$1',
      [dated.projectId],
    );
    const event = (date, title) =>
      db.query(
        `INSERT INTO lumical.special_dates(id,project_id,event_date,title)
      VALUES(gen_random_uuid(),$1,$2::date,$3)`,
        [dated.projectId, date, title],
      );
    await assert.rejects(event('2027-02-29', 'Invalid civil date'), {
      code: '22008',
    });
    await event('2027-02-28', 'Wrong year');
    await assert.rejects(
      persist(owner, dated.request),
      checkSql('23514', 'Special Date outside captured year'),
    );
    await db.query('DELETE FROM lumical.special_dates WHERE project_id=$1', [
      dated.projectId,
    ]);
    await event('2028-02-29', 'First event');
    await event('2028-02-29', 'Second event');
    await db.query(
      `INSERT INTO lumical.project_month_media(id,project_id,owner_id,month_id,asset_id,position,alt_text)
      SELECT gen_random_uuid(),project_id,$2,id,$3,0,'Reused source' FROM lumical.calendar_months WHERE project_id=$1 AND month_number=2`,
      [dated.projectId, owner.id, dated.source],
    );
    const withDates = await snapshot(
      db,
      (await persist(owner, dated.request)).id,
    );
    assert.deepEqual(
      withDates.dates.map(({ event_date }) => event_date),
      ['2028-02-29', '2028-02-29'],
    );
    assert.equal(
      withDates.pins.filter(({ asset_id }) => asset_id === dated.source).length,
      2,
    );
    console.log(
      'PASS: PostgreSQL rejects invalid month, position, foreign media and wrong reveal purpose, enforces full graph, and preserves leap-day duplicates',
    );

    if (legacy) {
      await assert.rejects(
        legacy.transactions.run(async (context) => {
          await legacy.projects.lock(owner.id, projectId, context);
          await legacy.projects.remove(owner.id, projectId, context);
        }),
        (error) => ['23503', 'P2003'].includes(dbCode(error)),
      );
      assert.equal(
        (
          await db.query(
            'SELECT count(*) AS count FROM lumical.calendar_months WHERE project_id=$1',
            [projectId],
          )
        ).rows[0].count,
        '12',
      );
    }
    await db.query(
      "UPDATE lumical.templates SET availability='ARCHIVED' WHERE id=$1",
      [templateId],
    );
    await db.query(
      "UPDATE lumical.calendar_projects SET title='Edited title',version=2 WHERE id=$1",
      [projectId],
    );
    await db.query(
      "UPDATE lumical.calendar_months SET caption='Edited caption' WHERE project_id=$1",
      [projectId],
    );
    await db.query(
      'DELETE FROM lumical.project_ar_experiences WHERE project_id=$1',
      [projectId],
    );
    await db.query(
      'DELETE FROM lumical.ar_target_artifacts WHERE project_id=$1',
      [projectId],
    );
    await db.query(
      'DELETE FROM lumical.project_month_media WHERE project_id=$1',
      [projectId],
    );
    if (legacy) {
      await assert.rejects(
        legacy.transactions.run((context) =>
          legacy.cleanup.request(fixture.source, owner.id, new Date(), context),
        ),
        checkSql('23514', 'Referenced media cannot be purged'),
      );
      const facts = (
        await db.query(
          'SELECT status,deleted_at FROM lumical.media_assets WHERE id=$1',
          [fixture.source],
        )
      ).rows[0];
      assert.deepEqual(facts, { status: 'READY', deleted_at: null });
      assert.equal(await legacy.cleanup.claim(new Date()), null);
      console.log(
        'PASS: actual pre-change build remains ready and its I05/I06 transactions cannot remove retained content',
      );
    }
    for (const assetId of [fixture.source, fixture.secondary, fixture.reveal]) {
      assert.equal(
        await transactions.run((context) =>
          cleanup.request(assetId, owner.id, confirmedAt, context),
        ),
        'RETAINED',
      );
      await assert.rejects(
        db.query(
          `INSERT INTO lumical.job_records(id,kind,object_id,operation_identity,condition,due_at,updated_at)
        VALUES(gen_random_uuid(),'MEDIA_DELETE',$1::uuid,'MEDIA_DELETE:'||$1::text,'PENDING',now(),now())`,
          [assetId],
        ),
        { code: '23514' },
      );
      await assert.rejects(
        db.query('DELETE FROM lumical.media_assets WHERE id=$1', [assetId]),
        { code: '23503' },
      );
    }
    assert.equal(
      (
        await observer.query(
          'SELECT deadlocks FROM pg_stat_database WHERE datname=current_database()',
        )
      ).rows[0].deadlocks,
      '0',
    );

    await db.query(
      "UPDATE lumical.media_assets SET status='UNAVAILABLE' WHERE id=$1",
      [fixture.secondary],
    );
    await cleanup.scan(new Date('2030-01-01T00:00:00Z'), 100);
    const scannedPinnedAsset = await db.query(
      "SELECT id FROM lumical.job_records WHERE object_id=$1 AND kind='MEDIA_DELETE'",
      [fixture.secondary],
    );
    assert.equal(scannedPinnedAsset.rowCount, 0);

    assert.deepEqual(await snapshot(db, first.id), historical);
    assert.deepEqual(await orderHistory(), before);
    console.log(
      'PASS: history survives Project, Month, Template, current artifact and Media changes; new and legacy cleanup cannot enqueue a retained pin',
    );
    await runFinalizationIntentCases({
      db, migration, blocker, observer, observeBlock,
      newOwner: () => account(db),
      graph: (owner) => currentGraph(db, owner, revision),
      snapshot,
      cleanupAsset: (id, ownerId, now) =>
        transactions.run((context) => cleanup.request(id, ownerId, now, context)),
    });
  } finally {
    await Promise.all([
      database.onModuleDestroy(),
      legacyDatabase?.onModuleDestroy(),
      observer.end(),
      blocker.end(),
      db.end(),
      migration.end(),
    ]);
    delete process.env.DATABASE_URL;
  }
});
