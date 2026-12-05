import type { TransactionContext } from '../../../platform/database/application/transactions';
import { Clock, Secrets } from '../../identity/application/ports';
import { ProjectRepository, type ProjectRecord } from './project-repository';
import { VersionGrantService } from './version-grant';
import {
  VersionShareRepository,
  type VersionShareRecord,
} from './version-share-repository';

const context = { scope: Symbol('test-transaction') } as TransactionContext;
const versionId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const shareId = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff';
const projectId = '11111111-2222-4333-8444-555555555555';
const ownerId = 'owner';
const now = new Date('2026-12-05T00:00:00.000Z');
const secret = 'raw-secret-material-never-recorded';

const project = {
  id: projectId,
  ownerId,
  version: 4,
  status: 'WORKING',
  title: 'A year of memories',
  recipientName: 'Bà ngoại',
  year: 2027,
  stylePresetId: 'classic',
  baselineNameVi: 'Mẫu',
  baselineNameEn: 'Design',
  baselineStyle: {},
  createdAt: now,
  updatedAt: now,
} as ProjectRecord;

function row(overrides: Partial<VersionShareRecord> = {}): VersionShareRecord {
  return {
    id: shareId,
    versionId,
    projectId,
    ownerId,
    status: 'ACTIVE',
    generation: 1,
    version: 1,
    credentialDigest: 'stored-digest-value',
    revokedAt: null,
    suspendedAt: null,
    restoredAt: null,
    restorationReason: null,
    createdAt: now,
    ...overrides,
  };
}

const scopeOf = () => jest.fn().mockResolvedValue({ versionId, projectId, ownerId });

function setup(
  overrides: {
    scope?: jest.Mock;
    lock?: jest.Mock;
    lockById?: jest.Mock;
    insertGrant?: jest.Mock;
    mutateGrant?: jest.Mock;
    project?: ProjectRecord;
  } = {},
) {
  const scope = overrides.scope ?? scopeOf();
  const lock = overrides.lock ?? jest.fn().mockResolvedValue(null);
  const lockById = overrides.lockById ?? jest.fn().mockResolvedValue(null);
  const insertGrant = overrides.insertGrant ?? jest.fn().mockResolvedValue(row());
  const mutateGrant = overrides.mutateGrant ?? jest.fn().mockResolvedValue(row());
  const secrets = {
    random: jest.fn().mockReturnValue(secret),
    digest: jest.fn().mockReturnValue('fresh-digest-value'),
  };
  const service = new VersionGrantService(
    { run: (work: (context: TransactionContext) => Promise<unknown>) => work(context) } as never,
    {
      scope,
      find: jest.fn().mockResolvedValue(null),
      lock,
      lockById,
      insertGrant,
      mutateGrant,
    } as unknown as VersionShareRepository,
    { find: jest.fn().mockResolvedValue(overrides.project ?? project) } as unknown as ProjectRepository,
    secrets as unknown as Secrets,
    { now: jest.fn().mockReturnValue(now) } as unknown as Clock,
  );
  return { service, scope, lock, lockById, insertGrant, mutateGrant, secrets };
}

describe('VersionGrantService first grant', () => {
  it('creates generation 1 and keeps the raw secret out of every record', async () => {
    const { service, insertGrant, secrets } = setup();
    const outcome = await service.firstGrant({ versionId });
    expect(outcome.kind).toBe('GRANTED');
    if (outcome.kind !== 'GRANTED') throw new Error('unreachable');
    expect(outcome.record.scope).toEqual({ shareId, versionId, generation: 1 });
    expect(outcome.record.status).toBe('ACTIVE');
    expect(secrets.digest).toHaveBeenCalledWith('version-share-credential', secret);
    expect(insertGrant).toHaveBeenCalledWith(
      { versionId, projectId, ownerId, credentialDigest: 'fresh-digest-value', now },
      context,
    );
    // DG-04 Option A: no raw secret and no digest crosses the record boundary.
    expect(JSON.stringify(outcome)).not.toContain(secret);
    expect(JSON.stringify(outcome)).not.toContain('fresh-digest-value');
    expect('credentialDigest' in outcome.record).toBe(false);
  });

  it('rejects a Version that already carries a grant', async () => {
    const { service, insertGrant } = setup({
      lock: jest.fn().mockResolvedValue(row()),
    });
    expect(await service.firstGrant({ versionId })).toEqual({
      kind: 'REJECTED',
      reason: 'CONFLICT',
    });
    expect(insertGrant).not.toHaveBeenCalled();
  });

  it('denies first grant on an Archived Project (AC3)', async () => {
    const { service, insertGrant, lock } = setup({
      project: { ...project, status: 'ARCHIVED' } as ProjectRecord,
    });
    expect(await service.firstGrant({ versionId })).toEqual({
      kind: 'REJECTED',
      reason: 'CONFLICT',
    });
    expect(lock).not.toHaveBeenCalled();
    expect(insertGrant).not.toHaveBeenCalled();
  });

  it('rejects an unknown Version as NOT_FOUND', async () => {
    const { service, insertGrant } = setup({
      scope: jest.fn().mockResolvedValue(null),
    });
    expect(await service.firstGrant({ versionId })).toEqual({
      kind: 'REJECTED',
      reason: 'NOT_FOUND',
    });
    expect(insertGrant).not.toHaveBeenCalled();
  });
});

describe('VersionGrantService rotate', () => {
  it('advances the generation, replaces the digest and clears revocation', async () => {
    const revoked = row({ status: 'REVOKED', generation: 3, version: 4, credentialDigest: null, revokedAt: now });
    const regenerated = row({ status: 'ACTIVE', generation: 4, version: 5, credentialDigest: 'fresh-digest-value', revokedAt: null });
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(revoked),
      mutateGrant: jest.fn().mockResolvedValue(regenerated),
    });
    const outcome = await service.rotate({ shareId, expectedGeneration: 3 });
    expect(outcome.kind).toBe('GRANTED');
    if (outcome.kind !== 'GRANTED') throw new Error('unreachable');
    expect(outcome.record.scope.generation).toBe(4);
    expect(outcome.record.status).toBe('ACTIVE');
    expect(mutateGrant).toHaveBeenCalledWith(
      {
        shareId,
        expectedGeneration: 3,
        mutation: { kind: 'ROTATE', credentialDigest: 'fresh-digest-value', now },
      },
      context,
    );
    expect(JSON.stringify(outcome)).not.toContain(secret);
  });

  it('rejects a stale generation without writing', async () => {
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(row({ generation: 5 })),
    });
    expect(await service.rotate({ shareId, expectedGeneration: 4 })).toEqual({
      kind: 'REJECTED',
      reason: 'CONFLICT',
    });
    expect(mutateGrant).not.toHaveBeenCalled();
  });

  it('rejects an unknown share as NOT_FOUND', async () => {
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(null),
    });
    expect(await service.rotate({ shareId, expectedGeneration: 1 })).toEqual({
      kind: 'REJECTED',
      reason: 'NOT_FOUND',
    });
    expect(mutateGrant).not.toHaveBeenCalled();
  });
});

describe('VersionGrantService revoke', () => {
  it('clears the verifying digest without advancing the generation (DG-04 Q2)', async () => {
    const active = row({ status: 'ACTIVE', generation: 2, version: 3 });
    const revoked = row({ status: 'REVOKED', generation: 2, version: 4, credentialDigest: null, revokedAt: now });
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(active),
      mutateGrant: jest.fn().mockResolvedValue(revoked),
    });
    const outcome = await service.revoke({ shareId, expectedGeneration: 2 });
    expect(outcome.kind).toBe('GRANTED');
    if (outcome.kind !== 'GRANTED') throw new Error('unreachable');
    expect(outcome.record.status).toBe('REVOKED');
    expect(outcome.record.scope.generation).toBe(2);
    expect(mutateGrant).toHaveBeenCalledWith(
      { shareId, expectedGeneration: 2, mutation: { kind: 'REVOKE', now } },
      context,
    );
  });

  it('is idempotent: repeating a revocation writes nothing', async () => {
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(row({ status: 'REVOKED', credentialDigest: null, revokedAt: now })),
    });
    const outcome = await service.revoke({ shareId, expectedGeneration: 1 });
    expect(outcome.kind).toBe('GRANTED');
    if (outcome.kind !== 'GRANTED') throw new Error('unreachable');
    expect(outcome.record.status).toBe('REVOKED');
    expect(mutateGrant).not.toHaveBeenCalled();
  });

  it('rejects a stale generation without writing', async () => {
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(row({ generation: 7 })),
    });
    expect(await service.revoke({ shareId, expectedGeneration: 6 })).toEqual({
      kind: 'REJECTED',
      reason: 'CONFLICT',
    });
    expect(mutateGrant).not.toHaveBeenCalled();
  });
});

describe('VersionGrantService restore', () => {
  it('resumes a suspended grant with a fresh next-generation credential (DG-04 Q1-A)', async () => {
    const suspended = row({ status: 'SUSPENDED', generation: 1, version: 2, suspendedAt: now, credentialDigest: 'old-generation-digest' });
    const restored = row({ status: 'ACTIVE', generation: 2, version: 3, suspendedAt: now, restoredAt: now, credentialDigest: 'fresh-digest-value' });
    const { service, mutateGrant, secrets } = setup({
      lockById: jest.fn().mockResolvedValue(suspended),
      mutateGrant: jest.fn().mockResolvedValue(restored),
    });
    const outcome = await service.restore({ shareId, expectedGeneration: 1 });
    expect(outcome.kind).toBe('GRANTED');
    if (outcome.kind !== 'GRANTED') throw new Error('unreachable');
    expect(outcome.record.scope.generation).toBe(2);
    expect(outcome.record.status).toBe('ACTIVE');
    expect(outcome.record.restoredAt).toBe(now.toISOString());
    expect(secrets.random).toHaveBeenCalledTimes(1);
    expect(mutateGrant).toHaveBeenCalledWith(
      {
        shareId,
        expectedGeneration: 1,
        mutation: { kind: 'RESTORE', credentialDigest: 'fresh-digest-value', now, reason: null },
      },
      context,
    );
    // The restored credential replaces the suspended generation's digest, so
    // the previously issued secret can never verify again — and because an
    // account-enable has no delivery channel, the fresh secret stays internal.
    expect(JSON.stringify(outcome)).not.toContain(secret);
    expect(JSON.stringify(outcome)).not.toContain('fresh-digest-value');
  });

  it('never resurrects a revoked grant (AC3)', async () => {
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(row({ status: 'REVOKED', credentialDigest: null, revokedAt: now })),
    });
    expect(await service.restore({ shareId, expectedGeneration: 1 })).toEqual({
      kind: 'REJECTED',
      reason: 'REVOCATION_IS_TERMINAL',
    });
    expect(mutateGrant).not.toHaveBeenCalled();
  });

  it('rejects restoring a grant that is not suspended', async () => {
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(row({ status: 'ACTIVE' })),
    });
    expect(await service.restore({ shareId, expectedGeneration: 1 })).toEqual({
      kind: 'REJECTED',
      reason: 'CONFLICT',
    });
    expect(mutateGrant).not.toHaveBeenCalled();
  });

  it('rejects a stale generation without writing', async () => {
    const { service, mutateGrant } = setup({
      lockById: jest.fn().mockResolvedValue(row({ status: 'SUSPENDED', generation: 9 })),
    });
    expect(await service.restore({ shareId, expectedGeneration: 8 })).toEqual({
      kind: 'REJECTED',
      reason: 'CONFLICT',
    });
    expect(mutateGrant).not.toHaveBeenCalled();
  });
});
