import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import { ActiveAccounts, Clock, Secrets } from '../../identity/application/ports';
import type { ActiveAccountPrincipal } from '../../identity/domain/identity';
import { ProjectError, assertProjectAction } from '../domain/project';
import { expectedVersion } from './project-contracts';
import { restartable, type ProjectBrowserContext } from './project-owner';
import { ProjectRepository } from './project-repository';
import type { GrantRejection, GrantResult, GrantRecord } from './grant-restoration';
import { VersionGrantService } from './version-grant';
import {
  ConcurrentVersionShare,
  VersionShareRepository,
  type ShareIntentOperation,
  type ShareIntentReplay,
  type VersionShareRecord,
  type VersionShareScope,
} from './version-share-repository';

/** The encrypted delivery window of a raw share response (DG-04 b). */
const SHARE_REPLAY_WINDOW_MS = 24 * 60 * 60 * 1000;

export type ShareDelivery = 'SECRET_DELIVERED' | 'SECRET_EXPIRED';

/** Scrubbed projection of the grant row — never a credential or digest. */
export interface ShareMetadataView {
  readonly status: 'ACTIVE' | 'REVOKED' | 'SUSPENDED';
  readonly generation: number;
  /** Row version: the ETag/If-Match of this grant. */
  readonly version: number;
  readonly createdAt: string;
  readonly revokedAt?: string;
  /** Set by an audited account-enable restore; rotate to re-deliver a link. */
  readonly restoredAt?: string;
}

export interface ShareMutationView {
  readonly metadata: ShareMetadataView;
  readonly delivery: ShareDelivery;
  /** Raw secret in the URL fragment only while the sealed replay window lasts. */
  readonly shareUrl: string | null;
}

/**
 * Owner side of the Version-only share (I11-P01). One transaction per attempt
 * covers authentication, owner scope, the Project domain gate, the intent
 * replay and the grant write, so a lost response replays the exact outcome
 * instead of racing a second credential into existence.
 */
@Injectable()
export class OwnerVersionShares {
  constructor(
    @Inject(ActiveAccounts) private readonly accounts: ActiveAccounts,
    @Inject(ProjectRepository) private readonly projects: ProjectRepository,
    @Inject(VersionShareRepository) private readonly shares: VersionShareRepository,
    @Inject(VersionGrantService) private readonly grants: VersionGrantService,
    @Inject(Secrets) private readonly secrets: Secrets,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  // Authentication, CSRF and Origin are re-checked on every attempt because a
  // restarted transaction restarts the whole workflow with it.
  private async run<T>(
    browser: ProjectBrowserContext,
    mutation: boolean,
    work: (
      actor: ActiveAccountPrincipal,
      context: TransactionContext,
    ) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.accounts.withActiveAccount(browser, mutation, work);
      } catch (error) {
        if (attempt >= 3 || !grantRestartable(error)) throw error;
      }
    }
  }

  // Owner path before anything else: unknown, foreign and path-mismatched
  // Versions share one safe 404 (API contract §13).
  private async scope(
    actor: ActiveAccountPrincipal,
    projectId: string,
    versionId: string,
    context: TransactionContext,
  ): Promise<VersionShareScope> {
    const scope = await this.shares.scope(versionId, context);
    if (!scope || scope.projectId !== projectId || scope.ownerId !== actor.id)
      throw new ProjectError('NOT_FOUND');
    return scope;
  }

  private async assertAction(
    actor: ActiveAccountPrincipal,
    projectId: string,
    context: TransactionContext,
    action: Parameters<typeof assertProjectAction>[2],
  ): Promise<void> {
    const project = await this.projects.find(actor.id, projectId, context);
    if (!project) throw new ProjectError('NOT_FOUND');
    assertProjectAction(actor, project, action);
  }

  async create(
    projectId: string,
    versionId: string,
    key: string | undefined,
    browser: ProjectBrowserContext,
  ): Promise<ShareMutationView> {
    return this.run(browser, true, async (actor, context) => {
      const scope = await this.scope(actor, projectId, versionId, context);
      const intentKey = idempotencyKey(key);
      const operation: ShareIntentOperation = 'VERSION_SHARE_CREATE';
      const requestDigest = digestOf([projectId, versionId]);
      const replay = await this.shares.replayIntent(actor.id, operation, intentKey, context);
      if (replay) return this.replayMutation(actor.id, operation, intentKey, requestDigest, replay);
      await this.assertAction(actor, scope.projectId, context, 'FIRST_SHARE');
      const outcome = await this.grants.createGrant(context, versionId);
      const minted = delivered(outcome);
      const row = await this.shares.find(versionId, context);
      if (!row) throw new ProjectError('NOT_FOUND');
      const metadata = metadataOf(row);
      const now = this.clock.now();
      await this.shares.completeIntent(
        {
          actorId: actor.id,
          operation,
          key: intentKey,
          requestDigest,
          shareId: row.id,
          safeResult: metadata,
          encryptedReplay: this.secrets.encrypt(
            minted.secret,
            replayBinding(actor.id, operation, intentKey, requestDigest),
          ),
          replayExpiresAt: new Date(now.getTime() + SHARE_REPLAY_WINDOW_MS),
          now,
        },
        context,
      );
      return {
        metadata,
        delivery: 'SECRET_DELIVERED',
        shareUrl: shareUrl(row.id, minted.secret),
      };
    });
  }

  async read(
    projectId: string,
    versionId: string,
    browser: ProjectBrowserContext,
  ): Promise<ShareMetadataView> {
    return this.run(browser, false, async (actor, context) => {
      await this.scope(actor, projectId, versionId, context);
      const row = await this.shares.find(versionId, context);
      if (!row) throw new ProjectError('NOT_FOUND');
      return metadataOf(row);
    });
  }

  async rotate(
    projectId: string,
    versionId: string,
    etag: string | undefined,
    key: string | undefined,
    browser: ProjectBrowserContext,
  ): Promise<ShareMutationView> {
    return this.run(browser, true, async (actor, context) => {
      const scope = await this.scope(actor, projectId, versionId, context);
      // Precondition first (428/422), then the key — the same order every
      // Project mutation answers in, with owner scope ahead of both.
      const expected = expectedVersion(etag);
      if (expected === undefined) throw new ProjectError('PRECONDITION_REQUIRED');
      const intentKey = idempotencyKey(key);
      const operation: ShareIntentOperation = 'VERSION_SHARE_ROTATE';
      const requestDigest = digestOf([projectId, versionId, expected]);
      const replay = await this.shares.replayIntent(actor.id, operation, intentKey, context);
      if (replay) return this.replayMutation(actor.id, operation, intentKey, requestDigest, replay);
      await this.assertAction(actor, scope.projectId, context, 'MANAGE_EXISTING_SHARE');
      const row = await this.shares.lock(versionId, context);
      if (!row) throw new ProjectError('CONFLICT');
      if (row.version !== expected) throw new ProjectError('VERSION_CONFLICT', undefined, row.version);
      const outcome = await this.grants.rotateGrant(context, row.id, row.generation);
      const minted = delivered(outcome);
      const updated = await this.shares.find(versionId, context);
      if (!updated) throw new ProjectError('NOT_FOUND');
      const metadata = metadataOf(updated);
      const now = this.clock.now();
      await this.shares.completeIntent(
        {
          actorId: actor.id,
          operation,
          key: intentKey,
          requestDigest,
          shareId: updated.id,
          safeResult: metadata,
          encryptedReplay: this.secrets.encrypt(
            minted.secret,
            replayBinding(actor.id, operation, intentKey, requestDigest),
          ),
          replayExpiresAt: new Date(now.getTime() + SHARE_REPLAY_WINDOW_MS),
          now,
        },
        context,
      );
      return {
        metadata,
        delivery: 'SECRET_DELIVERED',
        shareUrl: shareUrl(updated.id, minted.secret),
      };
    });
  }

  async revoke(
    projectId: string,
    versionId: string,
    etag: string | undefined,
    browser: ProjectBrowserContext,
  ): Promise<{ version: number }> {
    return this.run(browser, true, async (actor, context) => {
      const scope = await this.scope(actor, projectId, versionId, context);
      const expected = expectedVersion(etag);
      if (expected === undefined) throw new ProjectError('PRECONDITION_REQUIRED');
      await this.assertAction(actor, scope.projectId, context, 'MANAGE_EXISTING_SHARE');
      const row = await this.shares.lock(versionId, context);
      if (!row) throw new ProjectError('CONFLICT');
      // Repeating a revocation is safe: the terminal state answers 204 and
      // writes nothing, even for a stale precondition.
      if (row.status === 'REVOKED') return { version: row.version };
      if (row.version !== expected) throw new ProjectError('VERSION_CONFLICT', undefined, row.version);
      const result = await this.grants.revokeGrant(context, row.id, row.generation);
      if (result.kind === 'REJECTED') throw rejectionError(result.reason);
      const updated = await this.shares.find(versionId, context);
      if (!updated) throw new ProjectError('NOT_FOUND');
      return { version: updated.version };
    });
  }

  // A replay answers from the sealed intent: identical metadata, and the raw
  // secret only while its encrypted 24-hour window is open — never a rotation.
  private replayMutation(
    actorId: string,
    operation: ShareIntentOperation,
    intentKey: string,
    requestDigest: string,
    replay: ShareIntentReplay,
  ): ShareMutationView {
    if (replay.requestDigest !== requestDigest)
      throw new ProjectError('IDEMPOTENCY_CONFLICT');
    const metadata = validatedMetadata(replay.safeResult);
    if (!replay.encryptedReplay || !replay.replayExpiresAt || !replay.resourceId)
      throw new Error('Invalid share mutation replay record.');
    if (replay.replayExpiresAt <= this.clock.now())
      return { metadata, delivery: 'SECRET_EXPIRED', shareUrl: null };
    const secret = this.secrets.decrypt(
      replay.encryptedReplay,
      replayBinding(actorId, operation, intentKey, requestDigest),
    );
    return {
      metadata,
      delivery: 'SECRET_DELIVERED',
      shareUrl: shareUrl(replay.resourceId, secret),
    };
  }
}

// A race is worth restarting; a refusal from Identity, the domain or the
// contract is a truthful answer that must reach the client unchanged.
function grantRestartable(error: unknown): boolean {
  return error instanceof ConcurrentVersionShare || restartable(error);
}

function idempotencyKey(key: string | undefined): string {
  if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(key))
    throw new ProjectError('VALIDATION_FAILED');
  return key;
}

function digestOf(parts: readonly unknown[]): string {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

function replayBinding(
  actorId: string,
  operation: ShareIntentOperation,
  key: string,
  requestDigest: string,
): string {
  return `${actorId}:${operation}:${key}:${requestDigest}`;
}

function shareUrl(shareId: string, secret: string): string {
  // The fragment never reaches the server or its logs; P02 exchanges it.
  return `/share/${shareId}#${secret}`;
}

function metadataOf(row: VersionShareRecord): ShareMetadataView {
  return {
    status: row.status,
    generation: row.generation,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    ...(row.revokedAt ? { revokedAt: row.revokedAt.toISOString() } : {}),
    ...(row.restoredAt ? { restoredAt: row.restoredAt.toISOString() } : {}),
  };
}

function validatedMetadata(value: unknown): ShareMetadataView {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid share mutation replay record.');
  const candidate = value as Partial<ShareMetadataView>;
  if (
    typeof candidate.status !== 'string' ||
    typeof candidate.generation !== 'number' ||
    !Number.isSafeInteger(candidate.generation) ||
    candidate.generation < 1 ||
    typeof candidate.version !== 'number' ||
    !Number.isSafeInteger(candidate.version) ||
    candidate.version < 1 ||
    typeof candidate.createdAt !== 'string'
  )
    throw new Error('Invalid share mutation replay record.');
  return candidate as ShareMetadataView;
}

function delivered(outcome: { result: GrantResult; secret?: string }): {
  record: GrantRecord;
  secret: string;
} {
  if (outcome.result.kind === 'REJECTED') throw rejectionError(outcome.result.reason);
  if (!outcome.secret)
    throw new Error('A new share credential must be delivered with its record.');
  return { record: outcome.result.record, secret: outcome.secret };
}

function rejectionError(reason: GrantRejection): ProjectError {
  // NOT_FOUND stays 404; CONFLICT and REVOCATION_IS_TERMINAL are 409s.
  if (reason === 'NOT_FOUND') return new ProjectError('NOT_FOUND');
  return new ProjectError('CONFLICT');
}
