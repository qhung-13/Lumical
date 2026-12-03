import { Inject, Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import { Transactions } from '../../../platform/database/application/transactions';
import type { PrismaTransactions } from '../../../platform/database/infrastructure/prisma-transactions';
import type { Prisma } from '../../../platform/database/infrastructure/generated/client';
import { ProjectError } from '../domain/project';
import {
  VersionRepository,
  type VersionArtifactRecord,
  type VersionDetailRecord,
  type VersionReceiptRecord,
  type VersionReferenceRecord,
} from '../application/version-repository';

// Captured JSON stays an explicit bounded object; a corrupt scalar never
// reaches a public DTO.
function object(value: Prisma.JsonValue | null): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

// A captured Month image always carries its slot; a null position means the
// retained graph is damaged and never serves content.
function imageRecord(image: {
  readonly id: string;
  readonly position: number | null;
  readonly crop: Prisma.JsonValue | null;
  readonly altText: string | null;
}) {
  if (image.position === null)
    throw new ProjectError('MEDIA_UNAVAILABLE');
  return {
    referenceId: image.id,
    position: image.position,
    crop: image.crop === null ? null : object(image.crop),
    altText: image.altText,
  };
}

@Injectable()
export class PrismaVersionRepository extends VersionRepository {
  constructor(
    @Inject(Transactions) private readonly transactions: PrismaTransactions,
  ) {
    super();
  }

  private client(context: TransactionContext) {
    return this.transactions.clientFor(context);
  }

  async listVersions(
    ownerId: string,
    projectId: string,
    after: { readonly createdAt: Date; readonly id: string } | undefined,
    take: number,
    context: TransactionContext,
  ): Promise<VersionReceiptRecord[]> {
    const rows = await this.client(context).shareableCalendarVersion.findMany({
      where: { ownerId, projectId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(after ? { cursor: { id: after.id }, skip: 1 } : {}),
      take,
      select: {
        id: true,
        projectId: true,
        versionNumber: true,
        sourceProjectRevision: true,
        reviewedProjectVersion: true,
        createdAt: true,
      },
    });
    return rows.map((row) => ({ ...row, versionId: row.id }));
  }

  async findVersion(
    ownerId: string,
    projectId: string,
    versionId: string,
    context: TransactionContext,
  ): Promise<VersionDetailRecord | null> {
    const row = await this.client(context).shareableCalendarVersion.findFirst({
      where: { id: versionId, ownerId, projectId },
      select: {
        id: true,
        projectId: true,
        versionNumber: true,
        sourceProjectRevision: true,
        reviewedProjectVersion: true,
        createdAt: true,
        snapshotFormatVersion: true,
        title: true,
        year: true,
        recipientName: true,
        templateRevisionId: true,
        templateRevisionNumber: true,
        templateNameVi: true,
        templateNameEn: true,
        layout: true,
        stylePreset: true,
        months: {
          orderBy: { monthNumber: 'asc' },
          select: {
            monthNumber: true,
            caption: true,
            images: {
              orderBy: { position: 'asc' },
              select: { id: true, position: true, crop: true, altText: true },
            },
          },
        },
        dates: {
          orderBy: [{ eventDate: 'asc' }, { id: 'asc' }],
          select: { id: true, eventDate: true, title: true, note: true },
        },
        ar: {
          select: {
            monthNumber: true,
            targetId: true,
            revealReferenceId: true,
            readableText: true,
            reveal: { select: { category: true } },
          },
        },
      },
    });
    if (!row) return null;
    // A retained Version is captured whole; a missing AR row, fewer than twelve
    // Months or a preset without an id means the graph is damaged and never
    // serves content.
    const style = object(row.stylePreset);
    if (!row.ar || !row.ar.reveal || row.months.length !== 12)
      throw new ProjectError('MEDIA_UNAVAILABLE');
    if (typeof style.id !== 'string' || !style.id)
      throw new ProjectError('MEDIA_UNAVAILABLE');
    return {
      versionId: row.id,
      projectId: row.projectId,
      versionNumber: row.versionNumber,
      sourceProjectRevision: row.sourceProjectRevision,
      reviewedProjectVersion: row.reviewedProjectVersion,
      createdAt: row.createdAt,
      snapshotFormatVersion: row.snapshotFormatVersion,
      title: row.title,
      year: row.year,
      recipientName: row.recipientName,
      template: {
        revisionId: row.templateRevisionId,
        revisionNumber: row.templateRevisionNumber,
        nameVi: row.templateNameVi,
        nameEn: row.templateNameEn,
        layout: object(row.layout),
        style,
        presetId: style.id as string,
      },
      months: row.months.map((month) => ({
        monthNumber: month.monthNumber,
        caption: month.caption,
        images: month.images.map(imageRecord),
      })),
      specialDates: row.dates.map((date) => ({
        id: date.id,
        date: dateOnly(date.eventDate),
        title: date.title,
        note: date.note,
      })),
      ar: {
        monthNumber: row.ar.monthNumber,
        targetId: row.ar.targetId,
        revealReferenceId: row.ar.revealReferenceId,
        revealCategory: row.ar.reveal.category,
        readableText: row.ar.readableText,
      },
    };
  }

  async findReference(
    ownerId: string,
    projectId: string,
    versionId: string,
    referenceId: string,
    context: TransactionContext,
  ): Promise<VersionReferenceRecord | null> {
    const row = await this.client(context).shareableMediaReference.findFirst({
      where: { id: referenceId, ownerId, projectId, versionId },
      select: {
        id: true,
        versionId: true,
        purpose: true,
        assetId: true,
        ownerId: true,
        monthNumber: true,
        position: true,
        contentVersion: true,
        storageKey: true,
        storageGeneration: true,
        contentHash: true,
        byteLength: true,
        mimeType: true,
        asset: {
          select: { uploadIntentId: true, status: true, deletedAt: true },
        },
        // The reveal reference is deliverable only through this Version's AR
        // row, and only as its exact pin (CR-S01 proposal).
        revealMappings: { select: { versionId: true } },
      },
    });
    if (!row) return null;
    if (row.purpose === 'MONTH_IMAGE') {
      if (row.monthNumber === null || row.position === null) return null;
    } else if (row.revealMappings.length === 0) return null;
    return {
      referenceId: row.id,
      versionId: row.versionId,
      purpose: row.purpose,
      assetId: row.assetId,
      ownerId: row.ownerId,
      monthNumber: row.monthNumber,
      position: row.position,
      contentVersion: row.contentVersion,
      storageKey: row.storageKey,
      storageGeneration: row.storageGeneration,
      contentHash: row.contentHash,
      byteLength: row.byteLength,
      mimeType: row.mimeType,
      asset: row.asset,
    };
  }

  async findArtifact(
    ownerId: string,
    projectId: string,
    versionId: string,
    targetId: string,
    context: TransactionContext,
  ): Promise<VersionArtifactRecord | null> {
    const row = await this.client(context).shareableARSnapshot.findFirst({
      where: { versionId, ownerId, projectId, targetId },
      select: { targetId: true, artifactBytes: true, artifactDigest: true },
    });
    if (!row) return null;
    return {
      targetId: row.targetId,
      bytes: row.artifactBytes,
      digest: row.artifactDigest,
    };
  }
}
