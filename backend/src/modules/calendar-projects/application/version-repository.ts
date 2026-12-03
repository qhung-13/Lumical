import type { TransactionContext } from '../../../platform/database/application/transactions';

/**
 * Read side of the retained ShareableCalendarVersion graph (CR-S04). Every
 * method is owner-scoped in its WHERE clause: a foreign Project or Version
 * yields no row, so the transport can answer the same safe 404 for unknown and
 * foreign scopes. Records carry only captured facts — never live project state.
 */
export interface VersionReceiptRecord {
  readonly versionId: string;
  readonly projectId: string;
  readonly versionNumber: number;
  readonly sourceProjectRevision: number;
  readonly reviewedProjectVersion: number;
  readonly createdAt: Date;
}

export interface VersionImageRecord {
  readonly referenceId: string;
  readonly position: number;
  readonly crop: Record<string, unknown> | null;
  readonly altText: string | null;
}

export interface VersionMonthRecord {
  readonly monthNumber: number;
  readonly caption: string | null;
  readonly images: readonly VersionImageRecord[];
}

export interface VersionSpecialDateRecord {
  readonly id: string;
  /** Captured calendar date as `YYYY-MM-DD`. */
  readonly date: string;
  readonly title: string;
  readonly note: string | null;
}

export interface VersionDetailRecord extends VersionReceiptRecord {
  readonly snapshotFormatVersion: number;
  readonly title: string;
  readonly year: number;
  readonly recipientName: string;
  readonly template: {
    readonly revisionId: string;
    readonly revisionNumber: number;
    readonly nameVi: string;
    readonly nameEn: string;
    readonly layout: Record<string, unknown>;
    readonly style: Record<string, unknown>;
    readonly presetId: string;
  };
  readonly months: readonly VersionMonthRecord[];
  readonly specialDates: readonly VersionSpecialDateRecord[];
  readonly ar: {
    readonly monthNumber: number;
    readonly targetId: string;
    readonly revealReferenceId: string;
    readonly revealCategory: string;
    readonly readableText: string;
  };
}

/** One retained media reference plus the asset facts a byte request rechecks. */
export interface VersionReferenceRecord {
  readonly referenceId: string;
  readonly versionId: string;
  readonly purpose: 'MONTH_IMAGE' | 'AR_REVEAL';
  readonly assetId: string;
  readonly ownerId: string;
  readonly monthNumber: number | null;
  readonly position: number | null;
  readonly contentVersion: number;
  readonly storageKey: string;
  readonly storageGeneration: string;
  readonly contentHash: string;
  readonly byteLength: number;
  readonly mimeType: string;
  readonly asset: {
    readonly uploadIntentId: string;
    readonly status: string;
    readonly deletedAt: Date | null;
  };
}

export interface VersionArtifactRecord {
  readonly targetId: string;
  readonly bytes: Uint8Array;
  readonly digest: string;
}

export abstract class VersionRepository {
  abstract listVersions(
    ownerId: string,
    projectId: string,
    after: { readonly createdAt: Date; readonly id: string } | undefined,
    take: number,
    context: TransactionContext,
  ): Promise<VersionReceiptRecord[]>;

  abstract findVersion(
    ownerId: string,
    projectId: string,
    versionId: string,
    context: TransactionContext,
  ): Promise<VersionDetailRecord | null>;

  abstract findReference(
    ownerId: string,
    projectId: string,
    versionId: string,
    referenceId: string,
    context: TransactionContext,
  ): Promise<VersionReferenceRecord | null>;

  abstract findArtifact(
    ownerId: string,
    projectId: string,
    versionId: string,
    targetId: string,
    context: TransactionContext,
  ): Promise<VersionArtifactRecord | null>;
}
