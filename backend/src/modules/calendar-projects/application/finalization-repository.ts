import type { TransactionContext } from '../../../platform/database/application/transactions';
import type { ActiveAccountPrincipal } from '../../identity/domain/identity';
import type { VerifiedRetainedMedia } from '../domain/finalization-capture';

export const FINALIZATION_CREATE = 'FINALIZATION_CREATE';

export interface SnapshotCaptureRequest {
  readonly projectId: string;
  readonly ifMatch: string | undefined;
  readonly reviewedProjectVersion: number;
  readonly retainedMedia: readonly VerifiedRetainedMedia[];
  readonly intent?: {
    readonly keyDigest: string;
    readonly requestDigest: string;
  };
}

export interface StoredFinalizationVersion {
  readonly id: string;
  readonly projectId: string;
  readonly versionNumber: number;
  readonly sourceProjectRevision: number;
  readonly reviewedProjectVersion: number;
  readonly createdAt: Date;
}

export abstract class FinalizationRepository {
  abstract assertStandalone(): void;

  abstract findIntent(
    actorId: string,
    keyDigest: string,
    context: TransactionContext,
  ): Promise<{
    requestDigest: string;
    version: StoredFinalizationVersion | null;
  } | null>;

  abstract capture(
    actor: ActiveAccountPrincipal,
    request: SnapshotCaptureRequest,
    context: TransactionContext,
  ): Promise<StoredFinalizationVersion>;

  abstract databaseFailure(error: unknown): 'RETRY' | 'UNAVAILABLE' | null;
}
