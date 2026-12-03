import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import { ActiveAccounts } from '../../identity/application/ports';
import type { ActiveAccountPrincipal } from '../../identity/domain/identity';
import { MediaContent, mediaUnavailable } from '../../media/application/owner-media';
import { parseMediaRange, resolveMediaRange } from '../../media/application/media-range';
import type { PrivateContent } from '../../media/application/media-storage';
import type { VerifiedRetainedMedia } from '../domain/finalization-capture';
import { CreateFinalization, type FinalizationReceipt } from './create-finalization';
import { RetainedMediaStage } from './retained-media-stage';
import { restartable, type ProjectBrowserContext } from './project-owner';
import {
  assertProjectOwner,
  encodeProjectCursor,
  ProjectError,
  versionListInput,
} from '../domain/project';
import { ProjectRepository, type ProjectRecord } from './project-repository';
import {
  VersionRepository,
  type VersionDetailRecord,
  type VersionReceiptRecord,
  type VersionReferenceRecord,
} from './version-repository';

export interface VersionReceiptView {
  readonly versionId: string;
  readonly projectId: string;
  readonly versionNumber: number;
  readonly sourceProjectRevision: number;
  readonly reviewedProjectVersion: number;
  readonly createdAt: string;
}

export interface VersionDetailView extends VersionReceiptView {
  readonly snapshotFormatVersion: number;
  readonly title: string;
  readonly year: number;
  readonly recipientName: string;
  readonly template: {
    readonly revisionId: string;
    readonly revisionNumber: number;
    readonly name: { readonly vi: string; readonly en: string };
    readonly layout: Record<string, unknown>;
    readonly style: Record<string, unknown>;
    readonly presetId: string;
  };
  readonly months: readonly {
    readonly monthNumber: number;
    readonly caption: string | null;
    readonly images: readonly (VersionDetailRecord['months'][number]['images'][number] & {
      readonly contentPath: string;
    })[];
  }[];
  readonly specialDates: VersionDetailRecord['specialDates'];
  readonly ar: {
    readonly monthNumber: number;
    readonly target: { readonly targetId: string; readonly artifactPath: string };
    readonly reveal: {
      readonly referenceId: string;
      readonly mediaCategory: string;
      readonly contentPath: string;
      readonly readableText: string;
    };
  };
}

export interface VersionListPage {
  readonly data: readonly VersionReceiptView[];
  readonly meta: { readonly nextCursor: string | null; readonly hasMore: boolean };
}

export type VersionContentResult =
  | PrivateContent
  | { readonly kind: 'RANGE_NOT_SATISFIABLE'; readonly totalBytes: number };

/**
 * Owner-facing read/write surface of retained Versions (CR-S04). Reads share
 * Identity's transaction so one Project revision covers scope, list and
 * detail; byte requests reauthorize around provider I/O like the existing
 * private media routes and never hold an account lock across a provider call.
 */
@Injectable()
export class OwnerVersions {
  constructor(
    @Inject(ActiveAccounts) private readonly accounts: ActiveAccounts,
    @Inject(ProjectRepository) private readonly projects: ProjectRepository,
    @Inject(VersionRepository) private readonly versions: VersionRepository,
    @Inject(CreateFinalization) private readonly capture: CreateFinalization,
    @Inject(RetainedMediaStage) private readonly stage: RetainedMediaStage,
    @Inject(MediaContent) private readonly content: MediaContent,
  ) {}

  // Authentication, CSRF and Origin are re-checked on every attempt because a
  // restarted transaction restarts the whole workflow with it.
  private async read<T>(
    browser: ProjectBrowserContext,
    work: (
      actor: ActiveAccountPrincipal,
      context: TransactionContext,
    ) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.accounts.withActiveAccount(browser, false, work);
      } catch (error) {
        if (attempt >= 3 || !restartable(error)) throw error;
      }
    }
  }

  // Owner scope before anything else: an unknown and a foreign Project are the
  // same safe 404, and a Project the caller cannot see never reaches paging.
  private async scoped(
    actor: ActiveAccountPrincipal,
    id: string,
    context: TransactionContext,
  ): Promise<ProjectRecord> {
    const project = await this.projects.find(actor.id, id, context);
    if (!project) throw new ProjectError('NOT_FOUND');
    assertProjectOwner(actor, project);
    return project;
  }

  async finalize(
    id: string,
    body: unknown,
    ifMatch: string | undefined,
    idempotencyKey: string | undefined,
    browser: ProjectBrowserContext,
  ): Promise<FinalizationReceipt> {
    const ownerId = await this.read(browser, async (actor, context) =>
      (await this.scoped(actor, id, context)).ownerId,
    );
    const request = {
      projectId: id,
      ifMatch,
      idempotencyKey,
      body,
    };
    // The stage runs outside every database transaction so provider I/O never
    // sits under the capture locks; the capture rechecks each claim against
    // the locked rows and fails closed on any mismatch.
    let retainedMedia: readonly VerifiedRetainedMedia[];
    try {
      retainedMedia = await this.stage.resolve(ownerId, id);
    } catch (stageFailure) {
      // With no approved stage, only an authorized replay may still answer:
      // the command re-enters authorization and returns the durable receipt.
      try {
        return await this.capture.execute(browser, request, []);
      } catch (error) {
        if (error instanceof ProjectError && error.code === 'MEDIA_UNAVAILABLE')
          throw stageFailure;
        throw error;
      }
    }
    return this.capture.execute(browser, request, retainedMedia);
  }

  async list(
    id: string,
    input: unknown,
    browser: ProjectBrowserContext,
  ): Promise<VersionListPage> {
    const query = versionListInput(input);
    return this.read(browser, async (actor, context) => {
      const project = await this.scoped(actor, id, context);
      const rows = await this.versions.listVersions(
        actor.id,
        project.id,
        query.after,
        query.limit + 1,
        context,
      );
      const hasMore = rows.length > query.limit;
      const page = rows.slice(0, query.limit);
      const last = page.at(-1);
      return {
        data: page.map(toReceipt),
        meta: {
          nextCursor:
            hasMore && last
              ? encodeProjectCursor({
                  createdAt: last.createdAt,
                  id: last.versionId,
                })
              : null,
          hasMore,
        },
      };
    });
  }

  async detail(
    id: string,
    versionId: string,
    browser: ProjectBrowserContext,
  ): Promise<VersionDetailView> {
    return this.read(browser, async (actor, context) => {
      const project = await this.scoped(actor, id, context);
      const version = await this.versions.findVersion(
        actor.id,
        project.id,
        versionId,
        context,
      );
      if (!version) throw new ProjectError('NOT_FOUND');
      return toDetail(version);
    });
  }

  /**
   * Byte delivery for one retained reference. The reference is resolved and
   * owner-scoped before any provider I/O and rechecked afterwards, so a lost
   * scope or a changed pin never releases bytes (CR-S01 proposal S06).
   */
  async media(
    id: string,
    versionId: string,
    referenceId: string,
    browser: ProjectBrowserContext,
    method: 'GET' | 'HEAD',
    header: string | undefined,
    signal: AbortSignal,
  ): Promise<VersionContentResult> {
    const pin = await this.resolveReference(
      id,
      versionId,
      referenceId,
      browser,
      signal,
    );
    signal.throwIfAborted();
    let range;
    let resolved;
    try {
      range = method === 'GET' ? parseMediaRange(header) : undefined;
      resolved = range ? resolveMediaRange(range, pin.byteLength) : undefined;
    } catch {
      return { kind: 'RANGE_NOT_SATISFIABLE', totalBytes: pin.byteLength };
    }
    const result = await this.content.fetch(
      {
        object: {
          binding: {
            assetId: pin.assetId,
            ownerId: pin.ownerId,
            uploadIntentId: pin.asset.uploadIntentId,
          },
          storageKey: pin.storageKey,
          contentVersion: String(pin.contentVersion),
        },
        access: {
          kind: 'OWNER',
          actorId: pin.ownerId,
          ownerId: pin.ownerId,
        },
        method,
        range,
        rendition: 'ORIGINAL',
      },
      signal,
    );
    if (result.kind !== 'CONTENT')
      throw mediaUnavailable(result.kind === 'UNAVAILABLE');
    if (
      result.contentType !== pin.mimeType ||
      result.totalBytes !== pin.byteLength ||
      result.status !== (resolved ? 206 : 200) ||
      result.contentLength !==
        (resolved ? resolved.end - resolved.start + 1 : pin.byteLength) ||
      (resolved
        ? result.contentRange?.start !== resolved.start ||
          result.contentRange?.end !== resolved.end
        : result.contentRange !== undefined) ||
      (method === 'GET' && !result.body)
    )
      throw mediaUnavailable(true);
    // No account lock spans provider I/O. Reauthorize and recheck the exact
    // retained pin before releasing bytes after a slow upstream.
    const current = await this.resolveReference(
      id,
      versionId,
      referenceId,
      browser,
      signal,
    );
    signal.throwIfAborted();
    if (
      current.storageKey !== pin.storageKey ||
      current.contentVersion !== pin.contentVersion ||
      current.contentHash !== pin.contentHash
    )
      throw mediaUnavailable();
    return result;
  }

  /** Retained AR artifact bytes come from the captured row, never a live pointer. */
  async artifact(
    id: string,
    versionId: string,
    targetId: string,
    browser: ProjectBrowserContext,
  ): Promise<Uint8Array> {
    return this.read(browser, async (actor, context) => {
      const project = await this.scoped(actor, id, context);
      const record = await this.versions.findArtifact(
        actor.id,
        project.id,
        versionId,
        targetId,
        context,
      );
      if (!record) throw new ProjectError('NOT_FOUND');
      // A digest mismatch means the retained bytes are damaged; never serve
      // content that fails its own integrity check.
      if (
        createHash('sha256').update(record.bytes).digest('hex') !== record.digest
      )
        throw new ProjectError('MEDIA_UNAVAILABLE');
      return record.bytes;
    });
  }

  private async resolveReference(
    id: string,
    versionId: string,
    referenceId: string,
    browser: ProjectBrowserContext,
    signal?: AbortSignal,
  ): Promise<VersionReferenceRecord> {
    return this.read(browser, async (actor, context) => {
      signal?.throwIfAborted();
      const project = await this.scoped(actor, id, context);
      const reference = await this.versions.findReference(
        actor.id,
        project.id,
        versionId,
        referenceId,
        context,
      );
      if (!reference) throw new ProjectError('NOT_FOUND');
      if (
        reference.asset.status !== 'READY' ||
        reference.asset.deletedAt !== null ||
        !reference.storageKey.trim() ||
        !reference.storageGeneration.trim() ||
        !reference.mimeType ||
        !reference.byteLength
      )
        throw mediaUnavailable();
      return reference;
    });
  }
}

function toReceipt(version: VersionReceiptRecord): VersionReceiptView {
  return {
    versionId: version.versionId,
    projectId: version.projectId,
    versionNumber: version.versionNumber,
    sourceProjectRevision: version.sourceProjectRevision,
    reviewedProjectVersion: version.reviewedProjectVersion,
    createdAt: version.createdAt.toISOString(),
  };
}

function mediaPath(projectId: string, versionId: string, referenceId: string) {
  return `/api/v1/projects/${projectId}/versions/${versionId}/media/${referenceId}/content`;
}

function toDetail(version: VersionDetailRecord): VersionDetailView {
  const receipt = toReceipt(version);
  return {
    ...receipt,
    snapshotFormatVersion: version.snapshotFormatVersion,
    title: version.title,
    year: version.year,
    recipientName: version.recipientName,
    template: {
      revisionId: version.template.revisionId,
      revisionNumber: version.template.revisionNumber,
      name: { vi: version.template.nameVi, en: version.template.nameEn },
      layout: version.template.layout,
      style: version.template.style,
      presetId: version.template.presetId,
    },
    months: version.months.map((month) => ({
      ...month,
      images: month.images.map((image) => ({
        ...image,
        contentPath: mediaPath(
          version.projectId,
          version.versionId,
          image.referenceId,
        ),
      })),
    })),
    specialDates: version.specialDates,
    ar: {
      monthNumber: version.ar.monthNumber,
      target: {
        targetId: version.ar.targetId,
        artifactPath: `/api/v1/projects/${version.projectId}/versions/${version.versionId}/ar/targets/${version.ar.targetId}/artifact`,
      },
      reveal: {
        referenceId: version.ar.revealReferenceId,
        mediaCategory: version.ar.revealCategory,
        contentPath: mediaPath(
          version.projectId,
          version.versionId,
          version.ar.revealReferenceId,
        ),
        readableText: version.ar.readableText,
      },
    },
  };
}
