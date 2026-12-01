import { ProjectError } from './project';
import { usable, type ReadinessMedia } from './readiness';

export interface VerifiedRetainedMedia {
  readonly assetId: string;
  readonly ownerId: string;
  readonly contentVersion: number;
  readonly sourceStorageReference: string;
  readonly storageKey: string;
  readonly storageGeneration: string;
  readonly sourceContentHash: string;
  readonly contentHash: string;
  readonly byteLength: number;
  readonly mimeType: string;
}

export function assertCaptureMonths(
  months: readonly {
    monthNumber: number;
    images: readonly { position: number }[];
  }[],
) {
  if (
    months.length !== 12 ||
    new Set(months.map((month) => month.monthNumber)).size !== 12
  )
    throw new ProjectError('VALIDATION_FAILED');
  for (const { monthNumber, images } of months) {
    if (
      !Number.isInteger(monthNumber) ||
      monthNumber < 1 ||
      monthNumber > 12 ||
      images.length > 4 ||
      new Set(images.map((image) => image.position)).size !== images.length ||
      images.some(
        ({ position }) =>
          !Number.isInteger(position) || position < 0 || position > 3,
      )
    )
      throw new ProjectError('VALIDATION_FAILED');
  }
  if (!months.some((month) => month.images.length))
    throw new ProjectError('MEDIA_UNAVAILABLE');
}

export function verifiedMediaPin(
  ownerId: string,
  asset: (ReadinessMedia & { storageReference: string | null }) | null,
  evidence: VerifiedRetainedMedia | undefined,
) {
  if (
    !usable(asset, ownerId) ||
    !evidence ||
    evidence.assetId !== asset.id ||
    evidence.ownerId !== ownerId ||
    evidence.contentVersion !== asset.contentVersion ||
    evidence.sourceStorageReference !== asset.storageReference ||
    evidence.byteLength !== asset.verifiedBytes ||
    evidence.mimeType !== asset.contentType ||
    !asset.storageReference?.trim() ||
    !evidence.storageKey.trim() ||
    !evidence.storageGeneration.trim() ||
    evidence.storageKey === evidence.sourceStorageReference ||
    evidence.contentHash !== evidence.sourceContentHash ||
    !/^[a-f0-9]{64}$/.test(evidence.contentHash)
  )
    throw new ProjectError('MEDIA_UNAVAILABLE');
  return {
    assetId: asset.id,
    contentVersion: asset.contentVersion,
    sourceStorageReference: evidence.sourceStorageReference,
    storageKey: evidence.storageKey,
    storageGeneration: evidence.storageGeneration,
    contentHash: evidence.contentHash,
    byteLength: evidence.byteLength,
    mimeType: evidence.mimeType,
    category: asset.category,
    durationMs: asset.durationMs,
  };
}
