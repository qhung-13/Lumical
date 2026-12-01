import { createHash } from 'node:crypto';
import type { ActiveAccounts } from '../../identity/application/ports';
import { unauthenticated } from '../../identity/domain/identity';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import {
  CreateFinalization,
  type FinalizationRequest,
} from './create-finalization';
import type { FinalizationRepository } from './finalization-repository';
import type { ProjectRecord, ProjectRepository } from './project-repository';

const projectId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const actor = {
  id: 'owner',
  kind: 'account',
  accountStatus: 'ACTIVE',
  role: 'USER',
} as const;
const context: TransactionContext = { scope: Symbol() };
const authentication = {
  secret: 'session',
  csrf: 'csrf',
  origin: 'https://lumical.test',
};
const request: FinalizationRequest = {
  projectId,
  ifMatch: '"1"',
  idempotencyKey: 'original opaque key',
  body: { reviewedProjectVersion: 1 },
};
const project = {
  id: projectId,
  ownerId: actor.id,
  status: 'WORKING',
  version: 1,
};
const version = {
  id: 'version',
  projectId,
  versionNumber: 1,
  sourceProjectRevision: 1,
  reviewedProjectVersion: 1,
  createdAt: new Date('2026-11-30T00:00:00.123Z'),
};
const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
const requestDigest = digest([
  'FINALIZATION_CREATE',
  'request/v1',
  projectId,
  1,
  1,
]);
const originalReceipt = {
  versionId: version.id,
  projectId,
  versionNumber: 1,
  sourceProjectRevision: 1,
  reviewedProjectVersion: 1,
  createdAt: version.createdAt.toISOString(),
};

function setup() {
  const authorize = jest.fn<
    ReturnType<ActiveAccounts['withActiveAccount']>,
    Parameters<ActiveAccounts['withActiveAccount']>
  >((_auth, _mutation, work) => work(actor, context));
  const lock = jest.fn().mockResolvedValue(project);
  const findIntent = jest.fn().mockResolvedValue(null);
  const capture = jest.fn().mockResolvedValue(version);
  const assertStandalone = jest.fn();
  const databaseFailure = jest.fn().mockReturnValue(null);
  const command = new CreateFinalization(
    { withActiveAccount: authorize as ActiveAccounts['withActiveAccount'] },
    { lock } as unknown as ProjectRepository,
    {
      assertStandalone,
      findIntent,
      capture,
      databaseFailure,
    } as FinalizationRepository,
  );
  return {
    command,
    authorize,
    lock,
    findIntent,
    capture,
    assertStandalone,
    databaseFailure,
  };
}

it('normalizes only the Project UUID and binds an actor-scoped opaque key and canonical request', async () => {
  const { command, authorize, lock, findIntent, capture } = setup();
  const evidence = [] as const;
  await expect(
    command.execute(
      authentication,
      { ...request, projectId: projectId.toUpperCase() },
      evidence,
    ),
  ).resolves.toEqual(originalReceipt);
  expect(authorize).toHaveBeenCalledWith(
    authentication,
    true,
    expect.any(Function),
  );
  expect(lock).toHaveBeenCalledWith(actor.id, projectId, context);
  const keyDigest = digest([
    'FINALIZATION_CREATE',
    'key/v1',
    actor.id,
    request.idempotencyKey,
  ]);
  expect(findIntent).toHaveBeenCalledWith(actor.id, keyDigest, context);
  expect(capture).toHaveBeenCalledWith(
    actor,
    {
      projectId,
      ifMatch: '"1"',
      reviewedProjectVersion: 1,
      retainedMedia: evidence,
      intent: { keyDigest, requestDigest },
    },
    context,
  );
  await command.execute(authentication, {
    ...request,
    idempotencyKey: 'another opaque key',
  });
  expect(capture.mock.calls[1][1].intent).toEqual({
    keyDigest: digest([
      'FINALIZATION_CREATE',
      'key/v1',
      actor.id,
      'another opaque key',
    ]),
    requestDigest,
  });
});

it.each([
  [{ ifMatch: undefined }, 'PRECONDITION_REQUIRED'],
  [{ ifMatch: 'W/"1"' }, 'VALIDATION_FAILED'],
  [{ ifMatch: '"01"' }, 'VALIDATION_FAILED'],
  [{ ifMatch: '"0"' }, 'VALIDATION_FAILED'],
  [{ ifMatch: '"9007199254740992"' }, 'VALIDATION_FAILED'],
  [{ body: { reviewedProjectVersion: '1' } }, 'VALIDATION_FAILED'],
  [{ body: { reviewedProjectVersion: 2 } }, 'VALIDATION_FAILED'],
  [{ body: { reviewedProjectVersion: 1, ready: true } }, 'VALIDATION_FAILED'],
  [
    { body: { reviewedProjectVersion: 1, retainedMedia: [] } },
    'VALIDATION_FAILED',
  ],
  [{ idempotencyKey: undefined }, 'VALIDATION_FAILED'],
  [{ idempotencyKey: '   ' }, 'VALIDATION_FAILED'],
  [{ idempotencyKey: 'key\n' }, 'VALIDATION_FAILED'],
  [{ idempotencyKey: 'é'.repeat(513) }, 'VALIDATION_FAILED'],
] as const)(
  'rejects invalid input before searching intents',
  async (changes, code) => {
    const { command, findIntent, capture } = setup();
    await expect(
      command.execute(authentication, { ...request, ...changes }),
    ).rejects.toMatchObject({ code });
    expect(findIntent).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
  },
);

it('reauthorizes before lookup and replays the original outcome after edit and archive', async () => {
  const { command, findIntent, capture, authorize, lock } = setup();
  lock.mockResolvedValue({
    ...project,
    version: 3,
    status: 'ARCHIVED',
  } satisfies Partial<ProjectRecord>);
  findIntent.mockResolvedValue({ requestDigest, version });
  await expect(command.execute(authentication, request)).resolves.toEqual(
    originalReceipt,
  );
  expect(authorize.mock.invocationCallOrder[0]).toBeLessThan(
    lock.mock.invocationCallOrder[0],
  );
  expect(lock.mock.invocationCallOrder[0]).toBeLessThan(
    findIntent.mock.invocationCallOrder[0],
  );
  expect(capture).not.toHaveBeenCalled();
});

it('does not search intents for an inactive account or foreign Project', async () => {
  const { command, findIntent, authorize, lock } = setup();
  authorize.mockRejectedValueOnce(unauthenticated());
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    code: 'UNAUTHENTICATED',
  });
  expect(lock).not.toHaveBeenCalled();
  lock.mockResolvedValueOnce(null);
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    code: 'NOT_FOUND',
  });
  expect(findIntent).not.toHaveBeenCalled();
});

it('rejects changed requests before freshness and fails closed if a known result is inaccessible or mismatched', async () => {
  const { command, findIntent, capture } = setup();
  findIntent.mockResolvedValue({ requestDigest, version });
  await expect(
    command.execute(authentication, {
      ...request,
      ifMatch: '"2"',
      body: { reviewedProjectVersion: 2 },
    }),
  ).rejects.toMatchObject({ code: 'IDEMPOTENCY_CONFLICT' });
  findIntent.mockResolvedValue({ requestDigest, version: null });
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    code: 'NOT_FOUND',
  });
  findIntent.mockResolvedValue({
    requestDigest,
    version: { ...version, projectId: 'another project' },
  });
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    code: 'NOT_FOUND',
  });
  expect(capture).not.toHaveBeenCalled();
});

it('refuses a stale new intent and an archived current revision without capture', async () => {
  const { command, lock, capture } = setup();
  lock.mockResolvedValue({ ...project, version: 2, status: 'ARCHIVED' });
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    code: 'VERSION_CONFLICT',
    currentVersion: 2,
  });
  await expect(
    command.execute(authentication, {
      ...request,
      ifMatch: '"2"',
      body: { reviewedProjectVersion: 2 },
    }),
  ).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
  expect(capture).not.toHaveBeenCalled();
});

it('rechecks authorization after a transient conflict and resolves the winning intent', async () => {
  const { command, authorize, findIntent, capture, databaseFailure } = setup();
  capture.mockRejectedValueOnce(new Error('test transaction conflict'));
  databaseFailure.mockReturnValue('RETRY');
  findIntent
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ requestDigest, version });
  await expect(command.execute(authentication, request)).resolves.toEqual(
    originalReceipt,
  );
  expect(authorize).toHaveBeenCalledTimes(2);
  expect(capture).toHaveBeenCalledTimes(1);
});

it('bounds retries and then attempts one authorized receipt lookup without new capture', async () => {
  const { command, authorize, findIntent, capture, databaseFailure } = setup();
  capture.mockRejectedValue(new Error('test transaction conflict'));
  databaseFailure.mockReturnValue('RETRY');
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    status: 503,
  });
  expect(authorize).toHaveBeenCalledTimes(4);
  expect(findIntent).toHaveBeenCalledTimes(4);
  expect(capture).toHaveBeenCalledTimes(3);
});

it.each(['UNAVAILABLE', null])(
  'reconciles an uncertain commit through newly authorized receipt read (%s)',
  async (classification) => {
    const { command, authorize, findIntent, capture, databaseFailure } =
      setup();
    authorize.mockImplementationOnce(async (_auth, _mutation, work) => {
      await work(actor, context);
      throw new Error('test lost commit acknowledgement');
    });
    databaseFailure.mockReturnValue(classification);
    findIntent
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ requestDigest, version });
    await expect(command.execute(authentication, request)).resolves.toEqual(
      originalReceipt,
    );
    expect(authorize).toHaveBeenCalledTimes(2);
    expect(capture).toHaveBeenCalledTimes(1);
  },
);

it('does not interpret an unavailable database or a permanent capture error as a committed result', async () => {
  const { command, authorize, capture, databaseFailure } = setup();
  const failure = new Error('test storage or transaction error');
  capture.mockRejectedValue(failure);
  await expect(command.execute(authentication, request)).rejects.toBe(failure);
  databaseFailure.mockReturnValue('UNAVAILABLE');
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    status: 503,
  });
  expect(authorize).toHaveBeenCalledTimes(2);
  expect(capture).toHaveBeenCalledTimes(2);
});

it('applies a fresh authorization failure during uncertain-commit reconciliation', async () => {
  const { command, authorize, findIntent, capture } = setup();
  authorize
    .mockImplementationOnce(async (_auth, _mutation, work) => {
      await work(actor, context);
      throw new Error('test unclassified commit acknowledgement failure');
    })
    .mockRejectedValueOnce(unauthenticated());
  await expect(command.execute(authentication, request)).rejects.toMatchObject({
    code: 'UNAUTHENTICATED',
  });
  expect(authorize).toHaveBeenCalledTimes(2);
  expect(findIntent).toHaveBeenCalledTimes(1);
  expect(capture).toHaveBeenCalledTimes(1);
});
