import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  Prisma,
  type MediaAsset,
} from '../../../platform/database/infrastructure/generated/client';
import {
  Transactions,
  type TransactionContext,
} from '../../../platform/database/application/transactions';
import type { PrismaTransactions } from '../../../platform/database/infrastructure/prisma-transactions';
import type { ActiveAccountPrincipal } from '../../identity/domain/identity';
import {
  assertProjectVersion,
  expectedVersion,
} from '../application/project-contracts';
import {
  assertCaptureMonths,
  verifiedMediaPin,
} from '../domain/finalization-capture';
import {
  assertProjectAction,
  capturedStylePresets,
  projectLayout,
  projectName,
  ProjectError,
} from '../domain/project';
import { verifyStoredPreparation } from './prisma-readiness';
import { ProjectRepository } from '../application/project-repository';
import {
  FINALIZATION_CREATE,
  FinalizationRepository,
  type SnapshotCaptureRequest,
} from '../application/finalization-repository';

const versionReceipt = {
  id: true,
  projectId: true,
  versionNumber: true,
  sourceProjectRevision: true,
  reviewedProjectVersion: true,
  createdAt: true,
} satisfies Prisma.ShareableCalendarVersionSelect;

type CaptureAsset = Pick<
  MediaAsset,
  | 'id'
  | 'ownerId'
  | 'category'
  | 'status'
  | 'storageReference'
  | 'contentVersion'
  | 'verifiedBytes'
  | 'durationMs'
  | 'contentType'
  | 'verifiedAt'
  | 'deletedAt'
>;

function readinessMedia(asset: CaptureAsset) {
  return {
    ...asset,
    verified: asset.verifiedAt !== null,
    hasStorage: !!asset.storageReference,
    deleted: asset.deletedAt !== null,
  };
}

@Injectable()
export class PrismaFinalizationCapture extends FinalizationRepository {
  constructor(
    @Inject(Transactions) private readonly transactions: PrismaTransactions,
    @Inject(ProjectRepository) private readonly projects: ProjectRepository,
  ) {
    super();
  }

  assertStandalone(): void {
    this.transactions.assertNoActiveTransaction();
  }

  async findIntent(
    actorId: string,
    keyDigest: string,
    context: TransactionContext,
  ) {
    const db = this.transactions.clientFor(context);
    const intent = await db.finalizationIntent.findUnique({
      where: {
        actorId_operation_keyDigest: {
          actorId,
          operation: FINALIZATION_CREATE,
          keyDigest,
        },
      },
      select: { requestDigest: true, projectId: true, versionId: true },
    });
    if (!intent) return null;
    // Distinguish an absent intent from known history that cannot be returned.
    const version = await db.shareableCalendarVersion.findUnique({
      where: {
        id_projectId_ownerId: {
          id: intent.versionId,
          projectId: intent.projectId,
          ownerId: actorId,
        },
        project: { ownerId: actorId },
      },
      select: versionReceipt,
    });
    return { requestDigest: intent.requestDigest, version };
  }

  databaseFailure(error: unknown): 'RETRY' | 'UNAVAILABLE' | null {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return null;
    const { code, meta } = error;
    const cause = (
      meta?.driverAdapterError as
        | {
            cause?: { originalCode?: string; constraint?: { index?: string } };
          }
        | undefined
    )?.cause;
    const sqlState = meta?.code ?? cause?.originalCode;
    if (
      code === 'P2034' ||
      (['P2010', 'P2039'].includes(code) &&
        (sqlState === '40001' || sqlState === '40P01'))
    )
      return 'RETRY';

    const target = meta?.target;
    if (
      code === 'P2002' &&
      (target === 'finalization_intents_pkey' ||
        cause?.constraint?.index === 'finalization_intents_pkey' ||
        (meta?.modelName === 'FinalizationIntent' &&
          Array.isArray(target) &&
          target.join(',') === 'actor_id,operation,key_digest'))
    )
      return 'RETRY';

    if (
      ['P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2028'].includes(code) ||
      (typeof sqlState === 'string' &&
        ['08000', '08003', '08006', '08007', '57014', '57P01'].includes(
          sqlState,
        ))
    )
      return 'UNAVAILABLE';
    return null;
  }

  // Call from the ActiveAccounts mutation callback, with a server-verified
  // attestation. The caller owns retry of the complete Serializable transaction.
  async capture(
    actor: ActiveAccountPrincipal,
    request: SnapshotCaptureRequest,
    context: TransactionContext,
  ) {
    const db = this.transactions.clientFor(context);
    const active = await db.$queryRaw<{ id: string }[]>`
      SELECT id FROM lumical.users WHERE id = ${actor.id}::uuid AND status = 'ACTIVE' FOR UPDATE`;
    if (!active.length) throw new ProjectError('UNAUTHENTICATED');
    const project = await this.projects.lock(
      actor.id,
      request.projectId,
      context,
    );
    if (!project) throw new ProjectError('NOT_FOUND');
    const expected = expectedVersion(request.ifMatch);
    assertProjectVersion(project, expected);
    assertProjectAction(actor, project, 'EDIT');
    if (request.reviewedProjectVersion !== expected)
      throw new ProjectError('VALIDATION_FAILED');

    const projectId = project.id;
    const ownerId = actor.id;
    const baseline = await db.calendarProject.findUniqueOrThrow({
      where: { id_ownerId: { id: projectId, ownerId } },
      select: {
        templateRevision: {
          select: { id: true, templateId: true, revision: true },
        },
      },
    });
    projectName(project.title, 'title');
    projectName(project.recipientName, 'recipientName');
    const layout = projectLayout(project.baselineStyle);
    const stylePreset = capturedStylePresets(project.stylePresets).find(
      ({ id }) => id === project.stylePresetId,
    );
    if (!stylePreset) throw new ProjectError('VALIDATION_FAILED');
    const months = await db.calendarMonth.findMany({
      where: { projectId },
      take: 13,
      orderBy: { monthNumber: 'asc' },
      select: { id: true, monthNumber: true, caption: true },
    });
    const monthById = new Map(
      months.map((month) => [month.id, month.monthNumber]),
    );
    // Read the saved link rows before inspecting their MediaAssets. Query both
    // sides of the Month relationship so a corrupt link cannot disappear.
    const links = await db.projectMonthMedia.findMany({
      where: {
        OR: [{ projectId }, { monthId: { in: [...monthById.keys()] } }],
      },
      orderBy: [{ monthId: 'asc' }, { position: 'asc' }],
      take: 49,
    });
    const associations = links.map((link) => {
      const monthNumber = monthById.get(link.monthId);
      if (
        monthNumber === undefined ||
        link.ownerId !== ownerId ||
        link.projectId !== projectId
      )
        throw new ProjectError('MEDIA_UNAVAILABLE');
      return { ...link, monthNumber };
    });
    assertCaptureMonths(
      months.map(({ monthNumber }) => ({
        monthNumber,
        images: associations.filter(
          (image) => image.monthNumber === monthNumber,
        ),
      })),
    );
    // I08 publishes and confirms under the Project lock without changing the
    // saved revision. Lock its row too so a stale Serializable snapshot retries.
    await db.$queryRaw`SELECT id FROM lumical.project_ar_experiences
      WHERE project_id = ${projectId}::uuid AND owner_id = ${ownerId}::uuid FOR SHARE`;
    const ar = await db.projectARExperience.findUnique({
      where: { projectId_ownerId: { projectId, ownerId } },
      include: { artifact: true },
    });
    if (
      !ar ||
      !ar.artifact ||
      !ar.mappingConfirmedAt ||
      !ar.mappingConfirmationDigest
    )
      throw new ProjectError('CONFLICT');
    const { artifact } = ar;
    // Use I07's ordering for all asset rows. A pre-existing fence is excluded,
    // and the INSERT trigger rechecks the fence while it advances the row's MVCC version.
    const ids = [
      ...new Set([
        ...associations.map(({ assetId }) => assetId),
        ar.revealAssetId,
      ]),
    ];
    if (request.retainedMedia.length !== ids.length)
      throw new ProjectError('MEDIA_UNAVAILABLE');
    const evidenceById = new Map(
      request.retainedMedia.map((proof) => [proof.assetId, proof]),
    );
    const assets = await db.$queryRaw<CaptureAsset[]>`
      SELECT m.id, m.owner_id AS "ownerId", m.category::text AS category, m.status::text AS status,
        m.storage_reference AS "storageReference", m.content_version AS "contentVersion",
        m.verified_bytes AS "verifiedBytes", m.duration_ms AS "durationMs", m.content_type AS "contentType",
        m.verified_at AS "verifiedAt", m.deleted_at AS "deletedAt"
      FROM lumical.media_assets m
      WHERE m.owner_id = ${ownerId}::uuid
        AND m.id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
        AND m.deleted_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM lumical.job_records j WHERE j.object_id = m.id AND j.kind = 'MEDIA_DELETE')
      ORDER BY m.id FOR UPDATE OF m`;
    const media = new Map(
      assets.map((asset) => [asset.id, readinessMedia(asset)]),
    );
    const pins = new Map(
      ids.map((id) => [
        id,
        verifiedMediaPin(ownerId, media.get(id) ?? null, evidenceById.get(id)),
      ]),
    );
    const displayPins = associations.map(
      ({ assetId, monthNumber, position, crop, altText }) => {
        const pin = pins.get(assetId)!;
        if (pin.category !== 'IMAGE')
          throw new ProjectError('MEDIA_UNAVAILABLE');
        return {
          ...pin,
          id: randomUUID(),
          monthNumber,
          position,
          crop: crop ?? Prisma.DbNull,
          altText,
        };
      },
    );
    const source = displayPins.find(
      (pin) => pin.monthNumber === ar.monthNumber && pin.position === 0,
    );
    const primary = associations.find(
      (image) => image.monthNumber === ar.monthNumber && image.position === 0,
    );
    const reveal = pins.get(ar.revealAssetId)!;
    const { proof, mappingDigest, raster } = verifyStoredPreparation(
      project,
      ar,
      artifact,
      primary,
      source && media.get(source.assetId),
      media.get(reveal.assetId) ?? null,
    );
    if (
      !source ||
      !proof ||
      !raster ||
      !artifact.artifactBytes ||
      !artifact.preparedAt ||
      ar.mappingConfirmationDigest !== mappingDigest ||
      proof.sourceDigest !== source.contentHash
    )
      throw new ProjectError('CONFLICT');

    const [{ lastVersionNumber } = {}] = await db.$queryRaw<
      { lastVersionNumber: number }[]
    >`
      INSERT INTO lumical.finalization_sequences(project_id, owner_id, last_version_number)
      VALUES (${projectId}::uuid, ${ownerId}::uuid, 1)
      ON CONFLICT (project_id) DO UPDATE
      SET last_version_number = finalization_sequences.last_version_number + 1
      WHERE finalization_sequences.last_version_number < 2147483647
      RETURNING last_version_number AS "lastVersionNumber"`;
    if (lastVersionNumber === undefined) throw new ProjectError('CONFLICT');

    const version = await db.shareableCalendarVersion.create({
      data: {
        projectId,
        ownerId,
        sourceProjectRevision: project.version,
        reviewedProjectVersion: request.reviewedProjectVersion,
        versionNumber: lastVersionNumber,
        snapshotFormatVersion: 1,
        title: project.title,
        year: project.year,
        recipientName: project.recipientName,
        templateId: baseline.templateRevision.templateId,
        templateRevisionId: baseline.templateRevision.id,
        templateRevisionNumber: baseline.templateRevision.revision,
        templateNameVi: project.baselineNameVi,
        templateNameEn: project.baselineNameEn,
        layout: { ...layout },
        stylePreset: { ...stylePreset },
      },
      select: versionReceipt,
    });
    const scope = { versionId: version.id, projectId, ownerId };
    await db.shareableMonthSnapshot.createMany({
      data: months.map(({ monthNumber, caption }) => ({
        ...scope,
        monthNumber,
        caption,
      })),
    });
    // Native date and the snapshot insert trigger verify the exact saved civil
    // date and captured year. Copy in the database without buffering the list.
    await db.$executeRaw`
      INSERT INTO lumical.shareable_special_date_snapshots(id, version_id, project_id, owner_id, event_date, title, note)
      SELECT gen_random_uuid(), ${version.id}::uuid, project_id, ${ownerId}::uuid, event_date, title, note
      FROM lumical.special_dates WHERE project_id = ${projectId}::uuid`;
    const revealReferenceId = randomUUID();
    await db.shareableMediaReference.createMany({
      data: [
        ...displayPins.map((pin) => ({
          ...pin,
          ...scope,
          purpose: 'MONTH_IMAGE' as const,
        })),
        { ...reveal, ...scope, purpose: 'AR_REVEAL', id: revealReferenceId },
      ],
    });
    await db.shareableARSnapshot.create({
      data: {
        ...scope,
        sourceRevision: ar.sourceRevision,
        monthNumber: ar.monthNumber,
        sourceReferenceId: source.id,
        sourceHash: proof.sourceDigest,
        pixelDigest: raster.pixelDigest,
        region: {
          layout: layout.type,
          width: raster.width,
          height: raster.height,
        },
        compiler: raster.compiler,
        transform: raster.transform,
        artifactId: artifact.id,
        targetId: artifact.targetId,
        artifactBytes: artifact.artifactBytes,
        artifactDigest: proof.artifactDigest,
        preparedAt: artifact.preparedAt,
        mappingDigest: ar.mappingConfirmationDigest,
        mappingConfirmedAt: ar.mappingConfirmedAt,
        revealReferenceId,
        revealContentVersion: reveal.contentVersion,
        readableText: ar.readableText,
      },
    });
    if (request.intent) {
      await db.finalizationIntent.create({
        data: {
          ...request.intent,
          versionId: version.id,
          projectId,
          actorId: ownerId,
          operation: FINALIZATION_CREATE,
        },
      });
    }
    return version;
  }
}
