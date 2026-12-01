import {
  assertCaptureMonths,
  verifiedMediaPin,
  type VerifiedRetainedMedia,
} from './finalization-capture';
import type { ReadinessMedia } from './readiness';

const months = () =>
  Array.from({ length: 12 }, (_, i) => ({
    monthNumber: i + 1,
    images:
      i === 0
        ? [{ position: 0 }, { position: 1 }, { position: 2 }, { position: 3 }]
        : [],
  }));

it('accepts all twelve Months with empty Months and four saved positions', () => {
  expect(() => assertCaptureMonths(months())).not.toThrow();
});

it.each([
  () => months().slice(0, 11),
  () => [...months(), { monthNumber: 13, images: [] }],
  () =>
    months().map((month, i) =>
      i === 0 ? { ...month, monthNumber: 2 } : month,
    ),
  () =>
    months().map((month, i) =>
      i === 0 ? { ...month, monthNumber: 0 } : month,
    ),
  () =>
    months().map((month, i) =>
      i === 0 ? { ...month, images: [{ position: 4 }] } : month,
    ),
  () =>
    months().map((month, i) =>
      i === 0
        ? { ...month, images: [{ position: 0 }, { position: 0 }] }
        : month,
    ),
  () =>
    months().map((month, i) =>
      i === 0
        ? { ...month, images: [...month.images, { position: 0 }] }
        : month,
    ),
])('rejects an incomplete or invalid display graph', (graph) => {
  expect(() => assertCaptureMonths(graph())).toThrow('VALIDATION_FAILED');
});

it('requires a displayed personal image independently of any reveal', () => {
  expect(() =>
    assertCaptureMonths(months().map((month) => ({ ...month, images: [] }))),
  ).toThrow('MEDIA_UNAVAILABLE');
});

const asset: ReadinessMedia & { storageReference: string } = {
  id: 'asset',
  ownerId: 'owner',
  category: 'IMAGE',
  status: 'READY',
  contentVersion: 2,
  durationMs: null,
  contentType: 'image/png',
  verifiedBytes: 42,
  verified: true,
  hasStorage: true,
  deleted: false,
  storageReference: 'private-original',
};
const proof: VerifiedRetainedMedia = {
  assetId: 'asset',
  ownerId: 'owner',
  contentVersion: 2,
  sourceStorageReference: 'private-original',
  storageKey: 'private-retained',
  storageGeneration: 'immutable-generation',
  byteLength: 42,
  mimeType: 'image/png',
  sourceContentHash: 'a'.repeat(64),
  contentHash: 'a'.repeat(64),
};

it('projects only the verified immutable pin facts and scoped asset metadata', () => {
  expect(verifiedMediaPin('owner', asset, proof)).toEqual({
    assetId: asset.id,
    contentVersion: asset.contentVersion,
    sourceStorageReference: asset.storageReference,
    storageKey: proof.storageKey,
    storageGeneration: proof.storageGeneration,
    contentHash: proof.contentHash,
    byteLength: asset.verifiedBytes,
    mimeType: asset.contentType,
    category: 'IMAGE',
    durationMs: null,
  });
});

it.each([
  [null, proof],
  [{ ...asset, ownerId: 'foreign' }, proof],
  [{ ...asset, status: 'PENDING' as const }, proof],
  [{ ...asset, status: 'UNAVAILABLE' as const }, proof],
  [{ ...asset, deleted: true }, proof],
  [{ ...asset, contentVersion: 3 }, proof],
  [asset, undefined],
  [asset, { ...proof, storageGeneration: ' ' }],
  [asset, { ...proof, storageKey: proof.sourceStorageReference }],
  [asset, { ...proof, contentHash: 'b'.repeat(64) }],
  [asset, { ...proof, byteLength: 43 }],
])(
  'rejects missing, foreign, stale and mismatched retained bytes',
  (media, evidence) => {
    expect(() => verifiedMediaPin('owner', media, evidence)).toThrow(
      'MEDIA_UNAVAILABLE',
    );
  },
);
