import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { CalendarProjectsModule } from '../../dist/modules/calendar-projects/calendar-projects.module.js';
import { CreateFinalization } from '../../dist/modules/calendar-projects/application/create-finalization.js';
import { FinalizationRepository } from '../../dist/modules/calendar-projects/application/finalization-repository.js';
import { ProjectOwnerService } from '../../dist/modules/calendar-projects/application/project-owner.js';
import { ProjectRepository } from '../../dist/modules/calendar-projects/application/project-repository.js';
import { IdentityService } from '../../dist/modules/identity/application/identity-service.js';
import {
  ActiveAccounts,
  Clock,
  Secrets,
} from '../../dist/modules/identity/application/ports.js';
import { Transactions } from '../../dist/platform/database/application/transactions.js';
import { Prisma } from '../../dist/platform/database/infrastructure/generated/client.js';

const { Test } = createRequire(import.meta.url)('@nestjs/testing');
const origin = 'https://lumical.test';
const now = new Date('2026-12-01T00:00:00.000Z');
const tables = [
  'shareable_calendar_versions',
  'finalization_sequences',
  'shareable_month_snapshots',
  'shareable_special_date_snapshots',
  'shareable_media_references',
  'shareable_ar_snapshots',
  'finalization_intents',
];
const pgCode = (error) =>
  error.meta?.driverAdapterError?.cause?.originalCode ??
  error.meta?.code ??
  error.code;
const request = (fixture, key = randomUUID(), revision = 1) => ({
  projectId: fixture.projectId,
  ifMatch: `"${revision}"`,
  idempotencyKey: key,
  body: { reviewedProjectVersion: revision },
});

export async function runFinalizationIntentCases({
  db,
  migration,
  blocker,
  observer,
  observeBlock,
  newOwner,
  graph,
  snapshot,
  cleanupAsset,
}) {
  const savedEnv = Object.fromEntries(
    [
      'IDENTITY_COOKIE_MODE',
      'IDENTITY_SECRET_KEY',
      'IDENTITY_ALLOWED_ORIGINS',
    ].map((key) => [key, process.env[key]]),
  );
  process.env.IDENTITY_COOKIE_MODE = 'https';
  process.env.IDENTITY_SECRET_KEY = randomBytes(32).toString('hex');
  process.env.IDENTITY_ALLOWED_ORIGINS = origin;
  let app;
  try {
    app = await Test.createTestingModule({ imports: [CalendarProjectsModule] })
      .overrideProvider(Clock)
      .useValue({ now: () => now })
      .compile();
    await app.init();
    const command = app.get(CreateFinalization);
    const accounts = app.get(ActiveAccounts);
    const secrets = app.get(Secrets);
    const identity = app.get(IdentityService);
    const transactions = app.get(Transactions);
    const projects = app.get(ProjectRepository);
    const ownerCommands = app.get(ProjectOwnerService);
    const repository = app.get(FinalizationRepository);

    async function session(owner, expires = new Date(now.getTime() + 60_000)) {
      const secret = randomBytes(32).toString('base64url');
      const csrf = randomBytes(32).toString('base64url');
      await db.query(
        `INSERT INTO lumical.sessions(id,user_id,session_digest,csrf_digest,created_at,last_activity_at,
        idle_expires_at,absolute_expires_at) VALUES($1,$2,$3,$4,$5,$5,$6,$6)`,
        [
          randomUUID(),
          owner.id,
          secrets.digest('session', secret),
          secrets.digest('csrf-binding', csrf),
          new Date(Math.min(now.getTime(), expires.getTime() - 60_000)),
          expires,
        ],
      );
      return { secret, csrf, origin, ip: '127.0.0.1', requestId: randomUUID() };
    }
    function withHooks({ capture, authorize } = {}) {
      return new CreateFinalization(
        {
          withActiveAccount:
            authorize ?? accounts.withActiveAccount.bind(accounts),
        },
        projects,
        {
          assertStandalone: repository.assertStandalone.bind(repository),
          findIntent: repository.findIntent.bind(repository),
          databaseFailure: repository.databaseFailure.bind(repository),
          capture: capture ?? repository.capture.bind(repository),
        },
      );
    }
    async function assertCounts(projectId, versions = 0) {
      const expected =
        versions > 0
          ? [versions, 1, versions * 12, 0, versions * 3, versions, versions]
          : tables.map(() => 0);
      for (const [index, table] of tables.entries()) {
        const {
          rows: [{ count }],
        } = await db.query(
          `SELECT count(*)::int AS count FROM lumical.${table} WHERE project_id=$1`,
          [projectId],
        );
        assert.equal(count, expected[index], table);
      }
      if (versions) {
        const {
          rows: [{ last_version_number }],
        } = await db.query(
          'SELECT last_version_number FROM lumical.finalization_sequences WHERE project_id=$1',
          [projectId],
        );
        assert.equal(last_version_number, versions);
      }
    }
    async function captureFirst(auth, fixture, input, contender) {
      const entered = Promise.withResolvers();
      const release = Promise.withResolvers();
      const paused = withHooks({
        capture: async (actor, captureRequest, context) => {
          const result = await repository.capture(
            actor,
            captureRequest,
            context,
          );
          const [{ pid }] = await transactions.clientFor(context)
            .$queryRaw`SELECT pg_backend_pid() AS pid`;
          entered.resolve(pid);
          await release.promise;
          return result;
        },
      });
      const winner = paused.execute(auth, input, fixture.request.retainedMedia);
      void winner.catch(entered.reject);
      let competing;
      try {
        const pid = await entered.promise;
        // Start outside the winner's async transaction context.
        competing = contender();
        void competing.catch(() => {});
        await observeBlock(observer, pid);
      } finally {
        release.resolve();
      }
      return [await winner, await competing];
    }
    async function editFirst(write, competing) {
      await blocker.query('BEGIN');
      let outcome;
      try {
        await write(blocker);
        outcome = competing();
        void outcome.catch(() => {});
        await observeBlock(observer, blocker.processID);
        await blocker.query('COMMIT');
        return await outcome;
      } finally {
        await blocker.query('ROLLBACK');
      }
    }
    const owner = await newOwner();
    const other = await newOwner();
    const ownerAuth = await session(owner);
    const otherAuth = await session(other);
    const admin = await newOwner();
    await db.query("UPDATE lumical.users SET role='ADMIN' WHERE id=$1", [
      admin.id,
    ]);
    const adminAuth = await session(admin);
    const commerceTables = [
      'checkout_intents',
      'orders',
      'order_calendar_versions',
      'payment_attempts',
      'fulfillments',
      'recipient_shares',
    ];
    const commerceCounts = () =>
      Promise.all(
        commerceTables.map(
          async (table) =>
            (await db.query(`SELECT count(*) FROM lumical.${table}`)).rows[0]
              .count,
        ),
      );
    const beforeCommerce = await commerceCounts();

    const same = await graph(owner);
    const sameRequest = request(same);
    const [first, repeated] = await captureFirst(
      ownerAuth,
      same,
      sameRequest,
      () => command.execute(ownerAuth, sameRequest, same.request.retainedMedia),
    );
    assert.deepEqual(first, repeated);
    assert.equal(first.versionNumber, 1);
    await assertCounts(same.projectId, 1);
    console.log(
      'PASS CR-S03: same-key simultaneous commands return one durable receipt and one complete graph',
    );

    const two = await graph(owner);
    const [secondIntent, thirdIntent] = await captureFirst(
      ownerAuth,
      two,
      request(two),
      () => command.execute(ownerAuth, request(two), two.request.retainedMedia),
    );
    assert.notEqual(secondIntent.versionId, thirdIntent.versionId);
    assert.equal(
      secondIntent.sourceProjectRevision,
      thirdIntent.sourceProjectRevision,
    );
    assert.deepEqual(
      [secondIntent.versionNumber, thirdIntent.versionNumber],
      [1, 2],
    );
    await assertCounts(two.projectId, 2);

    const crossFirst = await graph(owner);
    const crossSecond = await graph(owner);
    const sharedKey = randomUUID();
    await captureFirst(
      ownerAuth,
      crossFirst,
      request(crossFirst, sharedKey),
      () =>
        assert.rejects(
          command.execute(
            ownerAuth,
            request(crossSecond, sharedKey),
            crossSecond.request.retainedMedia,
          ),
          { code: 'IDEMPOTENCY_CONFLICT' },
        ),
    );
    await assertCounts(crossFirst.projectId, 1);
    await assertCounts(crossSecond.projectId);

    // Drive the exact constraint with PostgreSQL independently of the race
    // above, which can be resolved by serialization before the insert.
    const {
      rows: [bound],
    } = await db.query(
      'SELECT key_digest, request_digest FROM lumical.finalization_intents WHERE project_id=$1',
      [crossFirst.projectId],
    );
    await assert.rejects(
      transactions.run((context) =>
        repository.capture(
          owner,
          {
            ...crossSecond.request,
            intent: {
              keyDigest: bound.key_digest,
              requestDigest: bound.request_digest,
            },
          },
          context,
        ),
      ),
      (error) =>
        error.code === 'P2002' && repository.databaseFailure(error) === 'RETRY',
    );
    await assertCounts(crossSecond.projectId);
    console.log(
      'PASS CR-S03: distinct keys allocate separate ordinals; cross-Project key races keep one receipt and the exact intent PK error is retryable',
    );

    const editedFirst = await graph(owner);
    let serializations = 0;
    const countSerialization = withHooks({
      authorize: async (...args) => {
        try {
          return await accounts.withActiveAccount(...args);
        } catch (error) {
          if (['P2034', '40001'].includes(pgCode(error))) serializations++;
          throw error;
        }
      },
    });
    await editFirst(
      (client) =>
        client.query(
          "UPDATE lumical.calendar_projects SET title='winner edit',version=2 WHERE id=$1",
          [editedFirst.projectId],
        ),
      () =>
        assert.rejects(
          countSerialization.execute(
            ownerAuth,
            request(editedFirst),
            editedFirst.request.retainedMedia,
          ),
          { code: 'VERSION_CONFLICT', currentVersion: 2 },
        ),
    );
    assert.ok(serializations > 0);
    await assertCounts(editedFirst.projectId);
    const capturedFirst = await graph(owner);
    const capturedRequest = request(capturedFirst);
    const [captured, edited] = await captureFirst(
      ownerAuth,
      capturedFirst,
      capturedRequest,
      () =>
        ownerCommands.patch(
          capturedFirst.projectId,
          { title: 'After capture' },
          '"1"',
          ownerAuth,
        ),
    );
    assert.equal(edited.version, 2);
    assert.equal(
      (await snapshot(db, captured.versionId)).root.title,
      'TEST ONLY',
    );
    assert.deepEqual(
      await command.execute(ownerAuth, capturedRequest),
      captured,
    );
    await assert.rejects(
      command.execute(
        ownerAuth,
        request(capturedFirst),
        capturedFirst.request.retainedMedia,
      ),
      { code: 'VERSION_CONFLICT', currentVersion: 2 },
    );
    console.log(
      'PASS CR-S03: real serialization retries reauthorize; edit-first rejects stale creation and capture-first preserves saved content',
    );

    const archivedFirst = await graph(owner);
    await editFirst(
      (client) =>
        client.query(
          "UPDATE lumical.calendar_projects SET status='ARCHIVED',version=2 WHERE id=$1",
          [archivedFirst.projectId],
        ),
      () =>
        assert.rejects(
          command.execute(
            ownerAuth,
            request(archivedFirst, randomUUID(), 2),
            archivedFirst.request.retainedMedia,
          ),
          { code: 'INVALID_TRANSITION' },
        ),
    );
    await assertCounts(archivedFirst.projectId);
    const archiveAfter = await graph(owner);
    const archiveRequest = request(archiveAfter);
    const [original, archived] = await captureFirst(
      ownerAuth,
      archiveAfter,
      archiveRequest,
      () => ownerCommands.archive(archiveAfter.projectId, '"1"', ownerAuth),
    );
    assert.equal(archived.status, 'ARCHIVED');
    assert.deepEqual(
      await command.execute(ownerAuth, archiveRequest),
      original,
    );
    await assert.rejects(
      command.execute(
        ownerAuth,
        request(archiveAfter, archiveRequest.idempotencyKey, 2),
      ),
      { code: 'IDEMPOTENCY_CONFLICT' },
    );
    await assert.rejects(command.execute(otherAuth, archiveRequest), {
      code: 'NOT_FOUND',
    });
    await assert.rejects(command.execute(adminAuth, archiveRequest), {
      code: 'NOT_FOUND',
    });
    await assert.rejects(
      command.execute(ownerAuth, {
        ...archiveRequest,
        projectId: randomUUID(),
      }),
      { code: 'NOT_FOUND' },
    );
    const expired = await session(owner, new Date(now.getTime() - 1));
    await assert.rejects(command.execute(expired, archiveRequest), {
      code: 'UNAUTHENTICATED',
    });
    await assert.rejects(
      command.execute({ ...ownerAuth, csrf: undefined }, archiveRequest),
      { status: 403 },
    );
    await assert.rejects(
      command.execute({ ...ownerAuth, origin: undefined }, archiveRequest),
      { status: 403 },
    );
    const otherGraph = await graph(other);
    const unrelated = await command.execute(
      otherAuth,
      request(otherGraph, archiveRequest.idempotencyKey),
      otherGraph.request.retainedMedia,
    );
    assert.notEqual(unrelated.versionId, original.versionId);
    await assertCounts(archiveAfter.projectId, 1);
    console.log(
      'PASS CR-S03: archive ordering and current authorization preserve replay privacy and actor namespace',
    );

    const deletedFirst = await graph(owner);
    await editFirst(
      async (client) => {
        await client.query(
          'SELECT id FROM lumical.calendar_projects WHERE id=$1 FOR UPDATE',
          [deletedFirst.projectId],
        );
        for (const table of [
          'project_ar_experiences',
          'ar_target_artifacts',
          'project_month_media',
          'calendar_months',
        ])
          await client.query(
            `DELETE FROM lumical.${table} WHERE project_id=$1`,
            [deletedFirst.projectId],
          );
        await client.query(
          'DELETE FROM lumical.calendar_projects WHERE id=$1',
          [deletedFirst.projectId],
        );
      },
      () =>
        assert.rejects(
          command.execute(
            ownerAuth,
            request(deletedFirst),
            deletedFirst.request.retainedMedia,
          ),
          { code: 'NOT_FOUND' },
        ),
    );
    await assertCounts(deletedFirst.projectId);
    const deleteAfter = await graph(owner);
    const deleteRequest = request(deleteAfter);
    const [saved] = await captureFirst(
      ownerAuth,
      deleteAfter,
      deleteRequest,
      () =>
        assert.rejects(
          ownerCommands.remove(
            deleteAfter.projectId,
            { confirmed: true },
            '"1"',
            ownerAuth,
          ),
          { code: 'CONFLICT' },
        ),
    );
    assert.deepEqual(await command.execute(ownerAuth, deleteRequest), saved);
    console.log(
      'PASS CR-S03: delete-first prevents fresh capture and capture-first blocks deletion without breaking replay',
    );

    const losesAuth = await newOwner();
    const losingSession = await session(losesAuth);
    const disableFirst = await graph(losesAuth);
    await editFirst(
      async (client) => {
        await client.query(
          "UPDATE lumical.users SET status='DISABLED',version=2 WHERE id=$1",
          [losesAuth.id],
        );
        await client.query(
          'UPDATE lumical.sessions SET revoked_at=$2 WHERE user_id=$1',
          [losesAuth.id, now],
        );
      },
      () =>
        assert.rejects(
          command.execute(
            losingSession,
            request(disableFirst),
            disableFirst.request.retainedMedia,
          ),
          { code: 'UNAUTHENTICATED' },
        ),
    );
    await assertCounts(disableFirst.projectId);
    const winsAuth = await newOwner();
    const winningSession = await session(winsAuth);
    const captureThenDisable = await graph(winsAuth);
    const disableRequest = request(captureThenDisable);
    const [preDisable, disabled] = await captureFirst(
      winningSession,
      captureThenDisable,
      disableRequest,
      () =>
        identity.changeAccountStatus(
          winsAuth.id,
          { status: 'DISABLED', reason: 'Disposable test' },
          randomUUID(),
          '"1"',
          adminAuth,
        ),
    );
    assert.equal(disabled.status, 'DISABLED');
    await assert.rejects(command.execute(winningSession, disableRequest), {
      code: 'UNAUTHENTICATED',
    });
    assert.equal(
      (await snapshot(db, preDisable.versionId)).root.id,
      preDisable.versionId,
    );
    await assertCounts(captureThenDisable.projectId, 1);
    console.log(
      'PASS CR-S03: disable-first denies capture; capture-first preserves history and later replay is denied',
    );

    const rollback = await graph(owner);
    const rollbackRequest = request(rollback);
    await migration.query(`CREATE TRIGGER zz_test_capture_failure BEFORE INSERT ON lumical.finalization_intents
      FOR EACH ROW EXECUTE FUNCTION lumical.test_capture_failure('before_receipt')`);
    for (const stage of [
      'after_root',
      'after_children',
      'after_pins',
      'before_receipt',
      'after_receipt',
    ]) {
      const injected = withHooks({
        capture: async (actor, input, context) => {
          await transactions.clientFor(context)
            .$queryRaw`SELECT set_config('lumical.test_capture_failure', ${stage}, true)`;
          const result = await repository.capture(actor, input, context);
          if (stage === 'after_receipt')
            throw Error('intentional capture fault after receipt');
          return result;
        },
      });
      await assert.rejects(
        injected.execute(
          ownerAuth,
          rollbackRequest,
          rollback.request.retainedMedia,
        ),
        /intentional capture fault/,
      );
      await assertCounts(rollback.projectId);
    }
    await assert.rejects(command.execute(ownerAuth, rollbackRequest), {
      code: 'MEDIA_UNAVAILABLE',
    });
    await assertCounts(rollback.projectId);
    assert.equal(
      (
        await command.execute(
          ownerAuth,
          rollbackRequest,
          rollback.request.retainedMedia,
        )
      ).versionNumber,
      1,
    );
    await assertCounts(rollback.projectId, 1);
    console.log(
      'PASS CR-S03: five transaction checkpoints and missing media evidence leave no partial receipt, pin or ordinal',
    );

    assert.equal(
      (
        await observer.query(
          'SELECT deadlocks FROM pg_stat_database WHERE datname=current_database()',
        )
      ).rows[0].deadlocks,
      '0',
    );
    const transient = await graph(owner);
    let captures = 0;
    let deadlockVictims = 0;
    const retry = withHooks({
      authorize: async (...args) => {
        try {
          return await accounts.withActiveAccount(...args);
        } catch (error) {
          if (['40P01', 'P2034'].includes(pgCode(error))) deadlockVictims++;
          throw error;
        }
      },
      capture: async (actor, input, context) => {
        captures++;
        if (captures === 1) {
          const client = transactions.clientFor(context);
          await client.$executeRaw`SELECT pg_advisory_xact_lock(420302)`;
          await client.$executeRaw`SELECT pg_advisory_xact_lock(420301)`;
        }
        return repository.capture(actor, input, context);
      },
    });
    // Only the test creates this cycle. Let the command's waiter detect the
    // cycle first by using a longer deadlock timeout on the bootstrap side.
    let victim;
    await observer.query('BEGIN');
    try {
      await observer.query("SET LOCAL deadlock_timeout='5s'");
      await observer.query('SELECT pg_advisory_xact_lock(420301)');
      victim = retry.execute(
        ownerAuth,
        request(transient),
        transient.request.retainedMedia,
      );
      void victim.catch(() => {});
      await observeBlock(blocker, observer.processID);
      await observer.query('SELECT pg_advisory_xact_lock(420302)');
      await observer.query('COMMIT');
    } finally {
      await observer.query('ROLLBACK');
    }
    assert.equal((await victim).versionNumber, 1);
    assert.equal(captures, 2);
    assert.equal(deadlockVictims, 1);
    await assertCounts(transient.projectId, 1);

    const lost = await graph(owner);
    const lostRequest = request(lost);
    await command.execute(ownerAuth, lostRequest, lost.request.retainedMedia); // Intentionally discard the response.
    await ownerCommands.patch(
      lost.projectId,
      { title: 'New saved revision' },
      '"1"',
      ownerAuth,
    );
    await ownerCommands.archive(lost.projectId, '"2"', ownerAuth);
    const recovered = await command.execute(ownerAuth, lostRequest);
    const durable = (
      await db.query(
        'SELECT version_id FROM lumical.finalization_intents WHERE project_id=$1',
        [lost.projectId],
      )
    ).rows[0];
    assert.equal(recovered.versionId, durable.version_id);
    assert.equal(recovered.sourceProjectRevision, 1);
    await assertCounts(lost.projectId, 1);

    const uncertain = await graph(owner);
    const uncertainRequest = request(uncertain);
    let acknowledgementLost = false;
    let authorizations = 0;
    const recover = withHooks({
      authorize: async (...args) => {
        authorizations++;
        const result = await accounts.withActiveAccount(...args);
        if (!acknowledgementLost) {
          acknowledgementLost = true;
          throw new Prisma.PrismaClientKnownRequestError(
            'test-only lost commit acknowledgement',
            { code: 'P1017', clientVersion: 'test' },
          );
        }
        return result;
      },
    });
    assert.deepEqual(
      await recover.execute(
        ownerAuth,
        uncertainRequest,
        uncertain.request.retainedMedia,
      ),
      await command.execute(ownerAuth, uncertainRequest),
    );
    assert.equal(authorizations, 2);
    await assertCounts(uncertain.projectId, 1);
    await assert.rejects(
      transactions.run(() => command.execute(ownerAuth, uncertainRequest)),
      /must own the transaction commit/,
    );
    console.log(
      'PASS CR-S03: a real forced deadlock retries; lost responses and simulated uncertain commits return the durable outcome',
    );

    await ownerCommands.replaceMonth(
      same.projectId,
      1,
      { images: [], caption: null },
      '"1"',
      ownerAuth,
    );
    assert.equal(await cleanupAsset(same.source, owner.id, now), 'RETAINED');
    const fenced = await graph(owner);
    // Construct a conflicting fixture through the disposable bootstrap connection.
    // The CR-S02 barrier cases above prove the supported race in both orders
    // without bypassing triggers. Here capture must reject even with staged facts.
    await observer.query("SET session_replication_role='replica'");
    try {
      await observer.query(
        `INSERT INTO lumical.job_records(id,kind,object_id,operation_identity,
        condition,due_at,updated_at) VALUES(gen_random_uuid(),'MEDIA_DELETE',$1::uuid,'MEDIA_DELETE:'||$1::text,'PENDING',now(),now())`,
        [fenced.secondary],
      );
    } finally {
      await observer.query("SET session_replication_role='origin'");
    }
    await assert.rejects(
      command.execute(ownerAuth, request(fenced), fenced.request.retainedMedia),
      { code: 'MEDIA_UNAVAILABLE' },
    );
    await assertCounts(fenced.projectId);
    console.log(
      'PASS CR-S03: a captured command pin retains detached Media and a durable fence blocks fresh capture',
    );
    assert.deepEqual(await commerceCounts(), beforeCommerce);
    console.log('PASS CR-S03: Commerce table counts are unchanged');
  } finally {
    await app?.close();
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}
