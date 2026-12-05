import { createHash } from 'node:crypto';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import { ActiveAccounts, Clock, Secrets } from '../../identity/application/ports';
import type { ActiveAccountPrincipal } from '../../identity/domain/identity';
import type { GrantResult } from './grant-restoration';
import { ProjectRepository, type ProjectRecord } from './project-repository';
import type { ProjectBrowserContext } from './project-owner';
import { OwnerVersionShares, type ShareMetadataView } from './version-shares';
import { VersionGrantService } from './version-grant';
import {
  VersionShareRepository,
  type ShareIntentReplay,
  type VersionShareRecord,
} from './version-share-repository';

const context = { scope: Symbol('test-transaction') } as TransactionContext;
const actor: ActiveAccountPrincipal = {
  kind: 'account',
  id: 'owner',
  role: 'USER',
  accountStatus: 'ACTIVE',
};
const versionId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const shareId = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff';
const projectId = '11111111-2222-4333-8444-555555555555';
const now = new Date('2026-12-05T00:00:00.000Z');
const later = new Date('2026-12-05T01:00:00.000Z');
const secret = 'raw-secret-material-never-recorded';
const key = 'idempotency-key-0123456789abcdef';
const browser = {} as ProjectBrowserContext;

const project = {
  id: projectId,
  ownerId: actor.id,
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
    ownerId: actor.id,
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

const metadata = (overrides: Partial<ShareMetadataView> = {}): ShareMetadataView => ({
  status: 'ACTIVE',
  generation: 1,
  version: 1,
  createdAt: now.toISOString(),
  ...overrides,
});

const sha256 = (parts: readonly unknown[]) =>
  createHash('sha256').update(JSON.stringify(parts)).digest('hex');

const granted = (record: VersionShareRecord): GrantResult => ({
  kind: 'GRANTED',
  record: {
    scope: { shareId: record.id, versionId: record.versionId, generation: record.generation },
    status: record.status,
  },
});

function setup(
  overrides: {
    scope?: jest.Mock;
    find?: jest.Mock;
    lock?: jest.Mock;
    replayIntent?: jest.Mock;
    completeIntent?: jest.Mock;
    createGrant?: jest.Mock;
    rotateGrant?: jest.Mock;
    revokeGrant?: jest.Mock;
    project?: ProjectRecord;
    decrypt?: jest.Mock;
  } = {},
) {
  const scope = overrides.scope ?? jest.fn().mockResolvedValue({ versionId, projectId, ownerId: actor.id });
  const find = overrides.find ?? jest.fn().mockResolvedValue(row());
  const lock = overrides.lock ?? jest.fn().mockResolvedValue(row());
  const replayIntent = overrides.replayIntent ?? jest.fn().mockResolvedValue(null);
  const completeIntent = overrides.completeIntent ?? jest.fn().mockResolvedValue(undefined);
  const createGrant =
    overrides.createGrant ??
    jest.fn().mockResolvedValue({ result: granted(row()), secret });
  const rotateGrant =
    overrides.rotateGrant ??
    jest.fn().mockResolvedValue({
      result: granted(row({ generation: 2, version: 2 })),
      secret,
    });
  const revokeGrant =
    overrides.revokeGrant ?? jest.fn().mockResolvedValue(granted(row({ status: 'REVOKED', version: 2 })));
  const secrets = {
    encrypt: jest.fn().mockReturnValue(Uint8Array.from([1, 2, 3])),
    decrypt: overrides.decrypt ?? jest.fn().mockReturnValue(secret),
    random: jest.fn().mockReturnValue(secret),
    digest: jest.fn().mockReturnValue('digest'),
  };
  const service = new OwnerVersionShares(
    {
      withActiveAccount: (
        _browser: unknown,
        _mutation: boolean,
        work: (actor: ActiveAccountPrincipal, context: TransactionContext) => Promise<unknown>,
      ) => work(actor, context),
    } as unknown as ActiveAccounts,
    { find: jest.fn().mockResolvedValue(overrides.project ?? project) } as unknown as ProjectRepository,
    { scope, find, lock, lockById: jest.fn(), replayIntent, completeIntent } as unknown as VersionShareRepository,
    { createGrant, rotateGrant, revokeGrant } as unknown as VersionGrantService,
    secrets as unknown as Secrets,
    { now: jest.fn().mockReturnValue(now) } as unknown as Clock,
  );
  return { service, scope, find, lock, replayIntent, completeIntent, createGrant, rotateGrant, revokeGrant, secrets };
}

describe('OwnerVersionShares create', () => {
  it('delivers the raw secret once and seals the replay intent', async () => {
    const { service, completeIntent, createGrant } = setup();
    const view = await service.create(projectId, versionId, key, browser);
    expect(view.delivery).toBe('SECRET_DELIVERED');
    expect(view.shareUrl).toBe(`/share/${shareId}#${secret}`);
    expect(view.metadata).toEqual(metadata());
    expect(createGrant).toHaveBeenCalledWith(context, versionId);
    expect(completeIntent).toHaveBeenCalledTimes(1);
    const intent = completeIntent.mock.calls[0][0] as {
      operation: string;
      requestDigest: string;
      safeResult: unknown;
      replayExpiresAt: Date;
      encryptedReplay: Uint8Array;
    };
    expect(intent.operation).toBe('VERSION_SHARE_CREATE');
    expect(intent.requestDigest).toBe(sha256([projectId, versionId]));
    expect(intent.safeResult).toEqual(metadata());
    expect(intent.replayExpiresAt).toEqual(new Date(now.getTime() + 24 * 60 * 60 * 1000));
    expect(intent.encryptedReplay).toEqual(Uint8Array.from([1, 2, 3]));
    // The mutation response never carries the credential or its digest.
    expect(JSON.stringify(view)).not.toContain('stored-digest-value');
  });

  it('replays the sealed delivery while the 24-hour window is open', async () => {
    const sealed: ShareIntentReplay = {
      requestDigest: sha256([projectId, versionId]),
      resourceId: shareId,
      safeResult: metadata(),
      encryptedReplay: Uint8Array.from([1, 2, 3]),
      replayExpiresAt: later,
    };
    const { service, createGrant, completeIntent } = setup({
      replayIntent: jest.fn().mockResolvedValue(sealed),
    });
    const view = await service.create(projectId, versionId, key, browser);
    expect(view.delivery).toBe('SECRET_DELIVERED');
    expect(view.shareUrl).toBe(`/share/${shareId}#${secret}`);
    expect(createGrant).not.toHaveBeenCalled();
    expect(completeIntent).not.toHaveBeenCalled();
  });

  it('replays the same metadata with SECRET_EXPIRED after the window closes', async () => {
    const sealed: ShareIntentReplay = {
      requestDigest: sha256([projectId, versionId]),
      resourceId: shareId,
      safeResult: metadata({ generation: 1, version: 1 }),
      encryptedReplay: Uint8Array.from([1, 2, 3]),
      replayExpiresAt: now, // equal to the clock: the window has closed
    };
    const { service, secrets } = setup({
      replayIntent: jest.fn().mockResolvedValue(sealed),
    });
    const view = await service.create(projectId, versionId, key, browser);
    expect(view).toEqual({
      metadata: metadata({ generation: 1, version: 1 }),
      delivery: 'SECRET_EXPIRED',
      shareUrl: null,
    });
    expect(secrets.decrypt).not.toHaveBeenCalled();
  });

  it('conflicts when the same key carries a different request', async () => {
    const sealed: ShareIntentReplay = {
      requestDigest: sha256(['different', 'request']),
      resourceId: shareId,
      safeResult: metadata(),
      encryptedReplay: Uint8Array.from([1, 2, 3]),
      replayExpiresAt: later,
    };
    const { service } = setup({ replayIntent: jest.fn().mockResolvedValue(sealed) });
    await expect(service.create(projectId, versionId, key, browser)).rejects.toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
    });
  });

  it('rejects a malformed Idempotency-Key before touching state', async () => {
    const { service, replayIntent } = setup();
    await expect(service.create(projectId, versionId, 'short', browser)).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
    });
    expect(replayIntent).not.toHaveBeenCalled();
  });

  it('denies first grant on an Archived Project (AC3)', async () => {
    const { service, createGrant } = setup({
      project: { ...project, status: 'ARCHIVED' } as ProjectRecord,
    });
    await expect(service.create(projectId, versionId, key, browser)).rejects.toMatchObject({
      code: 'INVALID_TRANSITION',
    });
    expect(createGrant).not.toHaveBeenCalled();
  });

  it('answers one safe 404 for unknown and foreign Versions', async () => {
    const { service, createGrant } = setup({
      scope: jest.fn().mockResolvedValue(null),
    });
    await expect(service.create(projectId, versionId, key, browser)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    const foreign = setup({
      scope: jest.fn().mockResolvedValue({ versionId, projectId, ownerId: 'someone-else' }),
    });
    await expect(foreign.service.create(projectId, versionId, key, browser)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect(createGrant).not.toHaveBeenCalled();
    expect(foreign.createGrant).not.toHaveBeenCalled();
  });
});

describe('OwnerVersionShares read', () => {
  it('returns scrubbed metadata and no credential material', async () => {
    const { service } = setup();
    const view = await service.read(projectId, versionId, browser);
    expect(view).toEqual(metadata());
    expect(JSON.stringify(view)).not.toContain(secret);
    expect(JSON.stringify(view)).not.toContain('stored-digest-value');
  });

  it('answers 404 when no grant exists yet', async () => {
    const { service } = setup({ find: jest.fn().mockResolvedValue(null) });
    await expect(service.read(projectId, versionId, browser)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});

describe('OwnerVersionShares rotate', () => {
  it('rotates under If-Match and seals the new delivery', async () => {
    const { service, rotateGrant, completeIntent } = setup({
      find: jest.fn().mockResolvedValue(row({ generation: 2, version: 2 })),
    });
    const view = await service.rotate(projectId, versionId, '"1"', key, browser);
    expect(view.delivery).toBe('SECRET_DELIVERED');
    expect(view.metadata.generation).toBe(2);
    expect(rotateGrant).toHaveBeenCalledWith(context, shareId, 1);
    const intent = completeIntent.mock.calls[0][0] as { operation: string; requestDigest: string };
    expect(intent.operation).toBe('VERSION_SHARE_ROTATE');
    expect(intent.requestDigest).toBe(sha256([projectId, versionId, 1]));
  });

  it('requires the precondition before anything else', async () => {
    const { service, replayIntent } = setup();
    await expect(service.rotate(projectId, versionId, undefined, key, browser)).rejects.toMatchObject({
      code: 'PRECONDITION_REQUIRED',
    });
    expect(replayIntent).not.toHaveBeenCalled();
  });

  it('rejects a stale ETag with the current version (412)', async () => {
    const { service, rotateGrant } = setup({
      lock: jest.fn().mockResolvedValue(row({ version: 6 })),
    });
    await expect(service.rotate(projectId, versionId, '"5"', key, browser)).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
      currentVersion: 6,
    });
    expect(rotateGrant).not.toHaveBeenCalled();
  });

  it('replays before the version comparison, so a lost response still replays', async () => {
    const sealed: ShareIntentReplay = {
      requestDigest: sha256([projectId, versionId, 5]),
      resourceId: shareId,
      safeResult: metadata({ generation: 2, version: 6 }),
      encryptedReplay: Uint8Array.from([1, 2, 3]),
      replayExpiresAt: later,
    };
    const { service, rotateGrant } = setup({
      replayIntent: jest.fn().mockResolvedValue(sealed),
      lock: jest.fn().mockResolvedValue(row({ version: 6 })),
    });
    // The stored ETag "5" is stale against the current row version 6, yet the
    // authorized replay answers instead of a 412 (API contract §11).
    const view = await service.rotate(projectId, versionId, '"5"', key, browser);
    expect(view.delivery).toBe('SECRET_DELIVERED');
    expect(view.metadata.version).toBe(6);
    expect(rotateGrant).not.toHaveBeenCalled();
  });

  it('conflicts when no grant exists to rotate', async () => {
    const { service, rotateGrant } = setup({ lock: jest.fn().mockResolvedValue(null) });
    await expect(service.rotate(projectId, versionId, '"1"', key, browser)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(rotateGrant).not.toHaveBeenCalled();
  });
});

describe('OwnerVersionShares revoke', () => {
  it('revokes under If-Match and reports the advanced row version', async () => {
    const { service, revokeGrant, find } = setup({
      revokeGrant: jest.fn().mockResolvedValue(granted(row({ status: 'REVOKED', version: 2 }))),
      find: jest.fn().mockResolvedValue(row({ status: 'REVOKED', version: 2 })),
    });
    const result = await service.revoke(projectId, versionId, '"1"', browser);
    expect(result).toEqual({ version: 2 });
    expect(revokeGrant).toHaveBeenCalledWith(context, shareId, 1);
    expect(find).toHaveBeenCalled();
  });

  it('treats a repeated revocation as safe without writing', async () => {
    const { service, revokeGrant } = setup({
      lock: jest.fn().mockResolvedValue(row({ status: 'REVOKED', credentialDigest: null, revokedAt: now })),
    });
    // Even a stale precondition answers the terminal state idempotently.
    const result = await service.revoke(projectId, versionId, '"99"', browser);
    expect(result).toEqual({ version: 1 });
    expect(revokeGrant).not.toHaveBeenCalled();
  });

  it('requires the precondition before touching the grant', async () => {
    const { service, revokeGrant } = setup();
    await expect(service.revoke(projectId, versionId, undefined, browser)).rejects.toMatchObject({
      code: 'PRECONDITION_REQUIRED',
    });
    expect(revokeGrant).not.toHaveBeenCalled();
  });

  it('rejects a stale ETag with the current version (412)', async () => {
    const { service, revokeGrant } = setup({
      lock: jest.fn().mockResolvedValue(row({ version: 6 })),
    });
    await expect(service.revoke(projectId, versionId, '"5"', browser)).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
      currentVersion: 6,
    });
    expect(revokeGrant).not.toHaveBeenCalled();
  });

  it('conflicts when no grant exists to revoke', async () => {
    const { service, revokeGrant } = setup({ lock: jest.fn().mockResolvedValue(null) });
    await expect(service.revoke(projectId, versionId, '"1"', browser)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(revokeGrant).not.toHaveBeenCalled();
  });
});
