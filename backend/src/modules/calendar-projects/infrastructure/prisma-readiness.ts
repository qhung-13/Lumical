import { Inject, Injectable } from '@nestjs/common';
import {
  Transactions,
  type TransactionContext,
} from '../../../platform/database/application/transactions';
import { PrismaTransactions } from '../../../platform/database/infrastructure/prisma-transactions';
import { ReadinessRepository } from '../application/readiness-repository';
import type { ProjectRecord } from '../application/project-repository';
import { ownerRevealBinding, usable, type PreparationProof, type ReadinessMedia, type ReadinessSnapshot } from '../domain/readiness';
import { sha256 } from '../application/prepare-target';
import { MINDAR_COMPILER, SOURCE_TRANSFORM } from './mindar-compiler';
import { projectLayout } from '../domain/project';
import { primaryPhotoAspect, validPrimaryPhotoRaster } from '../domain/primary-photo';
import { arMappingFingerprint } from './ar-mapping-fingerprint';
import { MAX_TARGET_BYTES } from '../application/target-compiler';
import type { ARTargetArtifact, ProjectARExperience } from '../../../platform/database/infrastructure/generated/client';

type StoredAR = Pick<ProjectARExperience,
  'monthNumber' | 'revealAssetId' | 'revealContentVersion' | 'readableText' | 'sourceRevision' | 'preparationStatus'>;
type StoredArtifact = Pick<ARTargetArtifact,
  'id' | 'projectId' | 'ownerId' | 'sourceRevision' | 'targetId' | 'status' | 'preparedAt' | 'artifactBytes' | 'artifactReference' | 'adapterMetadata'>;

export function verifyStoredPreparation(
  project: Pick<ProjectRecord, 'id' | 'ownerId' | 'version' | 'baselineStyle'>,
  ar: StoredAR | null,
  artifact: StoredArtifact | null,
  primary: { crop: unknown } | null | undefined,
  source: ReadinessMedia | null | undefined,
  reveal: ReadinessMedia | null,
) {
  const { id: projectId, ownerId } = project;
  const metadata = artifact?.adapterMetadata;
  const layout = projectLayout(project.baselineStyle).type;
  const fallback = ar && ownerRevealBinding(project, ar, reveal ?? null);
  let proof: PreparationProof | null = null;
  let raster: { width: number; height: number; pixelDigest: string; compiler: string; transform: string } | null = null;
  if (
    ar?.preparationStatus === 'READY' &&
    artifact?.status === 'READY' &&
    artifact.projectId === projectId &&
    artifact.ownerId === ownerId &&
    artifact.preparedAt &&
    artifact.sourceRevision === project.version &&
    artifact.artifactBytes?.length &&
    artifact.artifactBytes.length <= MAX_TARGET_BYTES &&
    metadata &&
    typeof metadata === 'object' &&
    !Array.isArray(metadata) &&
    metadata.compiler === MINDAR_COMPILER &&
    metadata.transform === SOURCE_TRANSFORM &&
    primary?.crop === null &&
    metadata.layout === layout &&
    validPrimaryPhotoRaster(metadata.regionWidth, metadata.regionHeight, primaryPhotoAspect(layout)) &&
    source?.category === 'IMAGE' &&
    usable(source, ownerId) &&
    fallback &&
    metadata.monthNumber === ar.monthNumber &&
    metadata.sourceAssetId === source.id &&
    metadata.sourceContentVersion === source.contentVersion &&
    metadata.revealAssetId === fallback.revealAssetId &&
    metadata.revealContentVersion === fallback.revealContentVersion &&
    typeof metadata.sourceDigest === 'string' &&
    /^[a-f0-9]{64}$/.test(metadata.sourceDigest) &&
    typeof metadata.pixelDigest === 'string' &&
    /^[a-f0-9]{64}$/.test(metadata.pixelDigest)
  ) {
    const artifactDigest = sha256(artifact.artifactBytes);
    if (
      artifact.artifactReference === `db:ar:${artifact.id}:${artifactDigest}`
    ) {
      raster = {
        width: Number(metadata.regionWidth), height: Number(metadata.regionHeight),
        pixelDigest: metadata.pixelDigest, compiler: metadata.compiler, transform: metadata.transform,
      };
      proof = {
        artifactDigest,
        sourceDigest: metadata.sourceDigest,
        revealAssetId: fallback.revealAssetId,
        revealContentVersion: fallback.revealContentVersion,
        fallback,
      };
    }
  }
  const mappingDigest = artifact && proof && arMappingFingerprint(artifact.id, artifact.targetId, proof);
  return { proof, mappingDigest, raster };
}

@Injectable()
export class PrismaReadinessRepository extends ReadinessRepository {
  constructor(
    @Inject(Transactions) private readonly transactions: PrismaTransactions,
  ) {
    super();
  }

  async read(
    project: ProjectRecord,
    context: TransactionContext,
  ): Promise<ReadinessSnapshot> {
    const client = this.transactions.clientFor(context);
    const { id: projectId, ownerId } = project;
    // SERIALIZABLE snapshot is established by ActiveAccounts before the root
    // read. Every following statement uses that same Prisma transaction client.
    const months = await client.calendarMonth.findMany({
      where: { projectId, project: { ownerId } },
      orderBy: { monthNumber: 'asc' },
      select: {
        monthNumber: true,
        projectMonthMedia_month: {
          where: { ownerId, projectId },
          orderBy: { position: 'asc' },
          select: { assetId: true, crop: true, position: true },
        },
      },
    });
    const ar = await client.projectARExperience.findUnique({
      where: { projectId_ownerId: { projectId, ownerId } },
      select: {
        monthNumber: true,
        revealAssetId: true,
        revealContentVersion: true,
        readableText: true,
        sourceRevision: true,
        preparationStatus: true,
        mappingConfirmationDigest: true,
        mappingConfirmedAt: true,
        artifact: {
          select: {
            projectId: true,
            ownerId: true,
            sourceRevision: true,
            targetId: true,
            status: true,
            id: true,
            preparedAt: true,
            artifactBytes: true,
            artifactReference: true,
            adapterMetadata: true,
          },
        },
      },
    });
    const ids = [
      ...new Set([
        ...months.flatMap((m) =>
          m.projectMonthMedia_month.map((i) => i.assetId),
        ),
        ...(ar ? [ar.revealAssetId] : []),
      ]),
    ];
    const assets = ids.length
      ? await client.mediaAsset.findMany({
          where: { id: { in: ids }, ownerId, deletedAt: null },
          select: {
            id: true,
            ownerId: true,
            category: true,
            status: true,
            contentVersion: true,
            verifiedBytes: true,
            durationMs: true,
            contentType: true,
            verifiedAt: true,
            storageReference: true,
          },
        })
      : [];
    // Match the existing owner-media boundary: any deletion intent makes the
    // media unusable, including a claimed/pending purge still labelled READY.
    const deleting = ids.length
      ? await client.jobRecord.findMany({
          where: { kind: 'MEDIA_DELETE', objectId: { in: ids } },
          select: { objectId: true },
        })
      : [];
    const deletedIds = new Set(deleting.map((job) => job.objectId));
    const media = new Map<string, ReadinessMedia>(
      assets.map(({ verifiedAt, storageReference, ...asset }) => [
        asset.id,
        {
          ...asset,
          verified: verifiedAt !== null,
          hasStorage: !!storageReference?.trim(),
          deleted: deletedIds.has(asset.id),
        },
      ]),
    );
    const artifact = ar?.artifact;
    const primary = ar && months.find((month) => month.monthNumber === ar.monthNumber)
      ?.projectMonthMedia_month.find((image) => image.position === 0);
    const source = primary && media.get(primary.assetId);
    const reveal = ar && media.get(ar.revealAssetId);
    const { proof, mappingDigest } = verifyStoredPreparation(
      project, ar, artifact ?? null, primary, source, reveal ?? null,
    );
    return {
      project: {
        id: project.id,
        ownerId,
        version: project.version,
        status: project.status,
        year: project.year,
        title: project.title,
        recipientName: project.recipientName,
      },
      months: months.map((month) => ({
        monthNumber: month.monthNumber,
        images: month.projectMonthMedia_month.flatMap(({ assetId }) => {
          const image = media.get(assetId);
          return image ? [image] : [];
        }),
      })),
      ar: ar
        ? {
            monthNumber: ar.monthNumber,
            revealAssetId: ar.revealAssetId,
            readableText: ar.readableText,
            sourceRevision: ar.sourceRevision,
            status: ar.preparationStatus,
            reveal: media.get(ar.revealAssetId) ?? null,
            target: artifact
              ? {
                  artifactId: artifact.id,
                  projectId: artifact.projectId,
                  ownerId: artifact.ownerId,
                  sourceRevision: artifact.sourceRevision,
                  targetId: artifact.targetId,
                  status: artifact.status,
                  monthNumber: proof ? ar.monthNumber : null,
                  proof,
                }
              : null,
            mappingReview: mappingDigest && ar.mappingConfirmedAt && ar.mappingConfirmationDigest === mappingDigest && artifact
              ? { projectId, ownerId, projectVersion: project.version, targetId: artifact.targetId }
              : null,
          }
        : null,
      review: null,
    };
  }
}
