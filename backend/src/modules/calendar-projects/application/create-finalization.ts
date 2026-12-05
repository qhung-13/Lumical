/// <reference lib="es2024.string" />
import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import { ActiveAccounts } from '../../identity/application/ports';
import {
  unavailable,
  type ActiveAccountPrincipal,
} from '../../identity/domain/identity';
import type { VerifiedRetainedMedia } from '../domain/finalization-capture';
import { assertProjectAction, ProjectError } from '../domain/project';
import {
  FINALIZATION_CREATE,
  FinalizationRepository,
  type StoredFinalizationVersion,
} from './finalization-repository';
import { assertProjectVersion, expectedVersion } from './project-contracts';
import { ProjectRepository, type ProjectRecord } from './project-repository';

const maxAttempts = 3; // Existing Project mutation retry budget.
const maxIdempotencyKeyBytes = 1024; // Match Project creation's opaque key validation.
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
type Authentication = Parameters<ActiveAccounts['withActiveAccount']>[0];

export interface FinalizationRequest {
  readonly projectId: string;
  readonly ifMatch: string | undefined;
  readonly idempotencyKey: string | undefined;
  readonly body: unknown;
}

export interface FinalizationReceipt {
  readonly versionId: string;
  readonly projectId: string;
  readonly versionNumber: number;
  readonly sourceProjectRevision: number;
  readonly reviewedProjectVersion: number;
  readonly createdAt: string;
}

function digest(parts: readonly (string | number)[]): string {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

function canonicalIntent(
  actorId: string,
  projectId: string,
  request: FinalizationRequest,
) {
  const expected = expectedVersion(request.ifMatch);
  if (expected === undefined) throw new ProjectError('PRECONDITION_REQUIRED');
  const { body, idempotencyKey: key } = request;
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).length !== 1 ||
    !Object.hasOwn(body, 'reviewedProjectVersion') ||
    typeof key !== 'string' ||
    !key.trim() ||
    !key.isWellFormed() ||
    /\p{Cc}/u.test(key) ||
    Buffer.byteLength(key, 'utf8') > maxIdempotencyKeyBytes
  )
    throw new ProjectError('VALIDATION_FAILED');
  const reviewed = (body as Record<string, unknown>).reviewedProjectVersion;
  if (reviewed !== expected) throw new ProjectError('VALIDATION_FAILED');
  return {
    expected,
    keyDigest: digest([FINALIZATION_CREATE, 'key/v1', actorId, key]),
    requestDigest: digest([
      FINALIZATION_CREATE,
      'request/v1',
      projectId,
      expected,
      reviewed,
    ]),
  };
}

function receipt(version: StoredFinalizationVersion): FinalizationReceipt {
  return {
    versionId: version.id,
    projectId: version.projectId,
    versionNumber: version.versionNumber,
    sourceProjectRevision: version.sourceProjectRevision,
    reviewedProjectVersion: version.reviewedProjectVersion,
    createdAt: version.createdAt.toISOString(),
  };
}

@Injectable()
export class CreateFinalization {
  constructor(
    @Inject(ActiveAccounts) private readonly accounts: ActiveAccounts,
    @Inject(ProjectRepository) private readonly projects: ProjectRepository,
    @Inject(FinalizationRepository)
    private readonly repository: FinalizationRepository,
  ) {}

  // Evidence comes from a trusted server-side stage before this command.
  // With no verified stage available, CR-S02 fails fresh capture closed.
  async execute(
    authentication: Authentication,
    request: FinalizationRequest,
    retainedMedia: readonly VerifiedRetainedMedia[] = [],
  ): Promise<FinalizationReceipt> {
    this.repository.assertStandalone();
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let captureReturned = false;
      try {
        return await this.authorized(
          authentication,
          request,
          async (actor, project, intent, context) => {
            const previous = await this.replay(
              actor.id,
              project.id,
              intent,
              context,
            );
            if (previous) return previous;
            assertProjectVersion(project, intent.expected);
            assertProjectAction(actor, project, 'EDIT');
            const version = await this.repository.capture(
              actor,
              {
                projectId: project.id,
                ifMatch: `"${intent.expected}"`,
                reviewedProjectVersion: intent.expected,
                retainedMedia,
                intent: {
                  keyDigest: intent.keyDigest,
                  requestDigest: intent.requestDigest,
                },
              },
              context,
            );
            const result = receipt(version);
            captureReturned = true;
            return result;
          },
        );
      } catch (error) {
        const failure = this.repository.databaseFailure(error);
        if (failure === 'RETRY' && attempt < maxAttempts) continue;
        if (failure === 'RETRY' || captureReturned) {
          const recovered = await this.reconcile(authentication, request);
          if (recovered) return recovered;
        }
        if (failure) throw unavailable();
        throw error;
      }
    }
    throw unavailable();
  }

  private authorized<T>(
    authentication: Authentication,
    request: FinalizationRequest,
    work: (
      actor: ActiveAccountPrincipal,
      project: ProjectRecord,
      intent: ReturnType<typeof canonicalIntent>,
      context: TransactionContext,
    ) => Promise<T>,
  ): Promise<T> {
    return this.accounts.withActiveAccount(
      authentication,
      true,
      async (actor, context) => {
        if (
          typeof request.projectId !== 'string' ||
          !uuid.test(request.projectId)
        )
          throw new ProjectError('NOT_FOUND');
        const project = await this.projects.lock(
          actor.id,
          request.projectId.toLowerCase(),
          context,
        );
        if (!project) throw new ProjectError('NOT_FOUND');
        const intent = canonicalIntent(actor.id, project.id, request);
        return work(actor, project, intent, context);
      },
    );
  }

  private async replay(
    actorId: string,
    projectId: string,
    intent: ReturnType<typeof canonicalIntent>,
    context: TransactionContext,
  ): Promise<FinalizationReceipt | null> {
    const saved = await this.repository.findIntent(
      actorId,
      intent.keyDigest,
      context,
    );
    if (!saved) return null;
    // Preserve a known intent if its historical scope cannot be loaded.
    if (!saved.version) throw new ProjectError('NOT_FOUND');
    if (saved.requestDigest !== intent.requestDigest)
      throw new ProjectError('IDEMPOTENCY_CONFLICT');
    if (
      saved.version.projectId !== projectId ||
      saved.version.sourceProjectRevision !== intent.expected ||
      saved.version.reviewedProjectVersion !== intent.expected
    )
      throw new ProjectError('NOT_FOUND');
    return receipt(saved.version);
  }

  private async reconcile(
    authentication: Authentication,
    request: FinalizationRequest,
  ) {
    // Re-enter authorization in a new transaction and resolve only a durable
    // receipt. A commit failure can lack a recognizable adapter error code.
    try {
      return await this.authorized(
        authentication,
        request,
        (actor, project, intent, context) =>
          this.replay(actor.id, project.id, intent, context),
      );
    } catch (error) {
      if (!this.repository.databaseFailure(error)) throw error;
    }
    throw unavailable();
  }
}
