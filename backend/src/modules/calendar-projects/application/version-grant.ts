import { Inject, Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import { Transactions } from '../../../platform/database/application/transactions';
import { Clock, Secrets, VERSION_SHARE_CREDENTIAL_KIND } from '../../identity/application/ports';
import type {
  GrantRecord,
  GrantRejection,
  GrantResult,
  GrantRestorationPort,
} from './grant-restoration';
import { ProjectRepository } from './project-repository';
import type { VersionShareRecord } from './version-share-repository';
import { VersionShareRepository } from './version-share-repository';

/**
 * I11-P01 — the grant state machine behind `GrantRestorationPort`.
 *
 * Every method is fail-closed: an unknown scope, a stale generation or an
 * ineligible state answers REJECTED and writes nothing. Rotation, revocation
 * and restoration all mutate the single `calendar_version_shares` row of the
 * Version, so at most one credential can ever be current (AC2).
 *
 * Credential policy (DG-04, approved 2026-12-05):
 *  - Every mint replaces the stored one-way digest; the raw secret exists only
 *    inside the returned outcome and never enters a record or log (Option A).
 *  - Restore mints a fresh digest and discards the raw secret — there is no
 *    delivery channel on an account-enable — so an old-generation secret can
 *    never verify again; the owner regenerates to re-deliver a link (Q1-A).
 *  - Revocation clears the digest without advancing the generation; a later
 *    rotate regenerates from that point, which is how an owner re-grants a
 *    revoked share while the revoked credential stays dead (Q2).
 */
@Injectable()
export class VersionGrantService implements GrantRestorationPort {
  constructor(
    @Inject(Transactions) private readonly transactions: Transactions,
    @Inject(VersionShareRepository) private readonly shares: VersionShareRepository,
    @Inject(ProjectRepository) private readonly projects: ProjectRepository,
    @Inject(Secrets) private readonly secrets: Secrets,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  // A nested call joins the caller's transaction, so owner workflows can keep
  // auth, intent and grant writes atomic; a standalone call owns one. The
  // workflow owner retries restartable races, never this state machine.
  firstGrant(input: { versionId: string; expectedGeneration?: number }): Promise<GrantResult> {
    // `expectedGeneration` cannot be compared: an absent grant has no
    // generation, and any existing row rejects regardless of the expectation.
    return this.transactions.run(
      async (context) => (await this.createGrant(context, input.versionId)).result,
    );
  }

  rotate(input: { shareId: string; expectedGeneration: number }): Promise<GrantResult> {
    return this.transactions.run(
      async (context) =>
        (await this.rotateGrant(context, input.shareId, input.expectedGeneration)).result,
    );
  }

  revoke(input: { shareId: string; expectedGeneration: number }): Promise<GrantResult> {
    return this.transactions.run((context) =>
      this.revokeGrant(context, input.shareId, input.expectedGeneration),
    );
  }

  restore(input: { shareId: string; expectedGeneration: number }): Promise<GrantResult> {
    return this.transactions.run((context) =>
      this.restoreGrant(context, input.shareId, input.expectedGeneration),
    );
  }

  /** Owner-route entry: same state machine as `firstGrant`, secret delivered. */
  async createGrant(
    context: TransactionContext,
    versionId: string,
  ): Promise<{ result: GrantResult; secret?: string }> {
    const scope = await this.shares.scope(versionId, context);
    if (!scope) return { result: reject('NOT_FOUND') };
    const project = await this.projects.find(scope.ownerId, scope.projectId, context);
    if (!project) return { result: reject('NOT_FOUND') };
    // AC3 / DG-04 f: archival never grants first access. The route already
    // ran the domain gate; this recheck keeps a standalone port caller closed.
    if (project.status === 'ARCHIVED') return { result: reject('CONFLICT') };
    const existing = await this.shares.lock(versionId, context);
    if (existing) return { result: reject('CONFLICT') };
    const minted = this.mint();
    const row = await this.shares.insertGrant(
      {
        versionId,
        projectId: scope.projectId,
        ownerId: scope.ownerId,
        credentialDigest: minted.digest,
        now: this.clock.now(),
      },
      context,
    );
    return { result: granted(row), secret: minted.secret };
  }

  /** Owner-route entry: same state machine as `rotate`, secret delivered. */
  async rotateGrant(
    context: TransactionContext,
    shareId: string,
    expectedGeneration: number,
  ): Promise<{ result: GrantResult; secret?: string }> {
    const row = await this.shares.lockById(shareId, context);
    if (!row) return { result: reject('NOT_FOUND') };
    if (row.generation !== expectedGeneration) return { result: reject('CONFLICT') };
    const minted = this.mint();
    const updated = await this.shares.mutateGrant(
      {
        shareId,
        expectedGeneration,
        mutation: { kind: 'ROTATE', credentialDigest: minted.digest, now: this.clock.now() },
      },
      context,
    );
    if (!updated) return { result: reject('CONFLICT') };
    return { result: granted(updated), secret: minted.secret };
  }

  async revokeGrant(
    context: TransactionContext,
    shareId: string,
    expectedGeneration: number,
  ): Promise<GrantResult> {
    const row = await this.shares.lockById(shareId, context);
    if (!row) return reject('NOT_FOUND');
    if (row.generation !== expectedGeneration) return reject('CONFLICT');
    // Idempotent: repeating a revocation returns the terminal record untouched.
    if (row.status === 'REVOKED') return granted(row);
    const updated = await this.shares.mutateGrant(
      { shareId, expectedGeneration, mutation: { kind: 'REVOKE', now: this.clock.now() } },
      context,
    );
    if (!updated) return reject('CONFLICT');
    return granted(updated);
  }

  async restoreGrant(
    context: TransactionContext,
    shareId: string,
    expectedGeneration: number,
  ): Promise<GrantResult> {
    const row = await this.shares.lockById(shareId, context);
    if (!row) return reject('NOT_FOUND');
    if (row.generation !== expectedGeneration) return reject('CONFLICT');
    // AC3: revocation is terminal for every restore path.
    if (row.status === 'REVOKED' || row.revokedAt !== null)
      return reject('REVOCATION_IS_TERMINAL');
    if (row.status !== 'SUSPENDED') return reject('CONFLICT');
    // Q1-A: mint the next generation's credential and drop the raw secret — an
    // account-enable has no delivery channel, so the previous secret stays
    // dead and the owner rotates to hand out a fresh link.
    const minted = this.mint();
    const updated = await this.shares.mutateGrant(
      {
        shareId,
        expectedGeneration,
        mutation: {
          kind: 'RESTORE',
          credentialDigest: minted.digest,
          now: this.clock.now(),
          reason: null,
        },
      },
      context,
    );
    if (!updated) return reject('CONFLICT');
    return granted(updated);
  }

  private mint(): { secret: string; digest: string } {
    const secret = this.secrets.random();
    return { secret, digest: this.secrets.digest(VERSION_SHARE_CREDENTIAL_KIND, secret) };
  }
}

function reject(reason: GrantRejection): GrantResult {
  return { kind: 'REJECTED', reason };
}

function granted(row: VersionShareRecord): GrantResult {
  const record: GrantRecord = {
    scope: { shareId: row.id, versionId: row.versionId, generation: row.generation },
    status: row.status,
    ...(row.revokedAt ? { revokedAt: row.revokedAt.toISOString() } : {}),
    ...(row.restoredAt ? { restoredAt: row.restoredAt.toISOString() } : {}),
    ...(row.restorationReason ? { restorationReason: row.restorationReason } : {}),
  };
  return { kind: 'GRANTED', record };
}
