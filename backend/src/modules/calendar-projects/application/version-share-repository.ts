import type { TransactionContext } from '../../../platform/database/application/transactions';

/**
 * I11-P01 persistence port for the Version-only grant subject.
 *
 * One row per retained Version is the database-level "at most one current
 * grant" rule; every writer below operates on that single row so a generation
 * can never fork into two live credentials. Intent rows reuse the shared
 * `idempotency_records` table, whose CHECK already bounds the encrypted share
 * replay to 24 hours after creation.
 */
export interface VersionShareScope {
  readonly versionId: string;
  readonly projectId: string;
  readonly ownerId: string;
}

export interface VersionShareRecord {
  readonly id: string;
  readonly versionId: string;
  readonly projectId: string;
  readonly ownerId: string;
  readonly status: 'ACTIVE' | 'REVOKED' | 'SUSPENDED';
  readonly generation: number;
  /** Row version: the ETag/If-Match of the grant, bumped by every mutation. */
  readonly version: number;
  readonly credentialDigest: string | null;
  readonly revokedAt: Date | null;
  readonly suspendedAt: Date | null;
  readonly restoredAt: Date | null;
  readonly restorationReason: string | null;
  readonly createdAt: Date;
}

/** Completed share intent as a replay sees it: metadata plus the sealed secret. */
export interface ShareIntentReplay {
  readonly requestDigest: string;
  readonly resourceId: string | null;
  readonly safeResult: unknown;
  readonly encryptedReplay: Uint8Array | null;
  readonly replayExpiresAt: Date | null;
}

export type ShareIntentOperation =
  | 'VERSION_SHARE_CREATE'
  | 'VERSION_SHARE_ROTATE';

/**
 * The single-row transition a grant mutation applies. ROTATE always mints the
 * given fresh digest and clears `revokedAt`, which is how an owner regenerates
 * a revoked share (DG-04 Q2); the previously issued secret stays dead because
 * the digest it verified against is replaced.
 */
export type ShareGrantMutation =
  | { readonly kind: 'ROTATE'; readonly credentialDigest: string; readonly now: Date }
  | { readonly kind: 'REVOKE'; readonly now: Date }
  | {
      readonly kind: 'RESTORE';
      readonly credentialDigest: string;
      readonly now: Date;
      readonly reason: string | null;
    };

/**
 * Two writers converged on the same share row or the same intent key. The
 * workflow owner restarts, at which point either the committed state answers
 * or the replay record does.
 */
export class ConcurrentVersionShare extends Error {}

export abstract class VersionShareRepository {
  /** Resolves the Version subject; callers enforce owner and path matching. */
  abstract scope(
    versionId: string,
    context: TransactionContext,
  ): Promise<VersionShareScope | null>;
  abstract find(
    versionId: string,
    context: TransactionContext,
  ): Promise<VersionShareRecord | null>;
  /** Row lock: mutations serialize on the single grant row of a Version. */
  abstract lock(
    versionId: string,
    context: TransactionContext,
  ): Promise<VersionShareRecord | null>;
  abstract lockById(
    shareId: string,
    context: TransactionContext,
  ): Promise<VersionShareRecord | null>;
  /** First grant only; a concurrent duplicate rejects via `ConcurrentVersionShare`. */
  abstract insertGrant(
    input: {
      readonly versionId: string;
      readonly projectId: string;
      readonly ownerId: string;
      readonly credentialDigest: string;
      readonly now: Date;
    },
    context: TransactionContext,
  ): Promise<VersionShareRecord>;
  /** Conditional on `expectedGeneration`; `null` means the row moved under us. */
  abstract mutateGrant(
    input: {
      readonly shareId: string;
      readonly expectedGeneration: number;
      readonly mutation: ShareGrantMutation;
    },
    context: TransactionContext,
  ): Promise<VersionShareRecord | null>;
  abstract replayIntent(
    actorId: string,
    operation: ShareIntentOperation,
    key: string,
    context: TransactionContext,
  ): Promise<ShareIntentReplay | null>;
  abstract completeIntent(
    input: {
      readonly actorId: string;
      readonly operation: ShareIntentOperation;
      readonly key: string;
      readonly requestDigest: string;
      readonly shareId: string;
      readonly safeResult: unknown;
      readonly encryptedReplay: Uint8Array;
      readonly replayExpiresAt: Date;
      readonly now: Date;
    },
    context: TransactionContext,
  ): Promise<void>;
}
