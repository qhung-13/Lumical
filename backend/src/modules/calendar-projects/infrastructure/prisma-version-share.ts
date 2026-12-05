import { Inject, Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../platform/database/application/transactions';
import { Transactions } from '../../../platform/database/application/transactions';
import { Prisma } from '../../../platform/database/infrastructure/generated/client';
import { PrismaTransactions } from '../../../platform/database/infrastructure/prisma-transactions';
import type {
  ShareGrantMutation,
  ShareIntentOperation,
  ShareIntentReplay,
  VersionShareRecord,
  VersionShareScope,
} from '../application/version-share-repository';
import { ConcurrentVersionShare, VersionShareRepository } from '../application/version-share-repository';

const COLUMNS = Prisma.sql`id, version_id AS "versionId", project_id AS "projectId",
  owner_id AS "ownerId", status::text AS "status", generation, version,
  credential_digest AS "credentialDigest", revoked_at AS "revokedAt",
  suspended_at AS "suspendedAt", restored_at AS "restoredAt",
  restoration_reason AS "restorationReason", created_at AS "createdAt"`;

const SHARE_SELECT = {
  id: true, versionId: true, projectId: true, ownerId: true, status: true,
  generation: true, version: true, credentialDigest: true, revokedAt: true,
  suspendedAt: true, restoredAt: true, restorationReason: true, createdAt: true,
};

function asRecord(row: Record<string, unknown>): VersionShareRecord {
  return row as unknown as VersionShareRecord;
}

@Injectable()
export class PrismaVersionShare extends VersionShareRepository {
  constructor(@Inject(Transactions) private readonly transactions: PrismaTransactions) {
    super();
  }
  private client(context: TransactionContext) {
    return this.transactions.clientFor(context);
  }

  async scope(versionId: string, context: TransactionContext) {
    const row = await this.client(context).shareableCalendarVersion.findUnique({
      where: { id: versionId },
      select: { id: true, projectId: true, ownerId: true },
    });
    return row
      ? ({ versionId: row.id, projectId: row.projectId, ownerId: row.ownerId } satisfies VersionShareScope)
      : null;
  }

  async find(versionId: string, context: TransactionContext) {
    return this.client(context).calendarVersionShare.findUnique({
      where: { versionId },
      select: SHARE_SELECT,
    });
  }

  async lock(versionId: string, context: TransactionContext) {
    const rows = await this.client(context).$queryRaw<Record<string, unknown>[]>`
      SELECT ${COLUMNS} FROM lumical.calendar_version_shares
      WHERE version_id = ${versionId}::uuid FOR UPDATE`;
    return rows[0] ? asRecord(rows[0]) : null;
  }

  async lockById(shareId: string, context: TransactionContext) {
    const rows = await this.client(context).$queryRaw<Record<string, unknown>[]>`
      SELECT ${COLUMNS} FROM lumical.calendar_version_shares
      WHERE id = ${shareId}::uuid FOR UPDATE`;
    return rows[0] ? asRecord(rows[0]) : null;
  }

  async insertGrant(
    input: {
      versionId: string;
      projectId: string;
      ownerId: string;
      credentialDigest: string;
      now: Date;
    },
    context: TransactionContext,
  ) {
    try {
      return await this.client(context).calendarVersionShare.create({
        data: {
          versionId: input.versionId,
          projectId: input.projectId,
          ownerId: input.ownerId,
          status: 'ACTIVE',
          generation: 1,
          version: 1,
          credentialDigest: input.credentialDigest,
          createdAt: input.now,
        },
      });
    } catch (error) {
      // The unique(version_id) index is the "one current grant" rule racing
      // another writer; the workflow restarts and answers from committed state.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new ConcurrentVersionShare();
      throw error;
    }
  }

  async mutateGrant(
    input: { shareId: string; expectedGeneration: number; mutation: ShareGrantMutation },
    context: TransactionContext,
  ) {
    const { mutation } = input;
    const data: Prisma.CalendarVersionShareUpdateManyMutationInput =
      mutation.kind === 'ROTATE'
        ? {
            status: 'ACTIVE',
            generation: { increment: 1 },
            version: { increment: 1 },
            credentialDigest: mutation.credentialDigest,
            // A regenerated share is no longer revoked; history lives in the
            // generation counter and the audit trail, not in this live state.
            revokedAt: null,
          }
        : mutation.kind === 'REVOKE'
          ? {
              status: 'REVOKED',
              revokedAt: mutation.now,
              // Revocation clears the verifying digest (CHECK-enforced) and
              // deliberately does not advance the generation: regeneration is
              // what mints the next credential (DG-04 Q2).
              credentialDigest: null,
              version: { increment: 1 },
            }
          : {
              status: 'ACTIVE',
              generation: { increment: 1 },
              version: { increment: 1 },
              credentialDigest: mutation.credentialDigest,
              restoredAt: mutation.now,
              restorationReason: mutation.reason,
            };
    const updated = await this.client(context).calendarVersionShare.updateMany({
      where: { id: input.shareId, generation: input.expectedGeneration },
      data,
    });
    if (updated.count === 0) return null;
    return this.client(context).calendarVersionShare.findUnique({
      where: { id: input.shareId },
      select: SHARE_SELECT,
    });
  }

  async replayIntent(actorId: string, operation: ShareIntentOperation, key: string, context: TransactionContext) {
    const record = await this.client(context).idempotencyRecord.findUnique({
      where: { actorId_operation_key: { actorId, operation, key } },
      select: {
        requestDigest: true, resourceId: true, safeResult: true,
        encryptedReplay: true, replayExpiresAt: true,
      },
    });
    if (!record) return null;
    return {
      requestDigest: record.requestDigest,
      resourceId: record.resourceId,
      safeResult: record.safeResult,
      encryptedReplay: record.encryptedReplay,
      replayExpiresAt: record.replayExpiresAt,
    } satisfies ShareIntentReplay;
  }

  async completeIntent(
    input: {
      actorId: string;
      operation: ShareIntentOperation;
      key: string;
      requestDigest: string;
      shareId: string;
      safeResult: unknown;
      encryptedReplay: Uint8Array;
      replayExpiresAt: Date;
      now: Date;
    },
    context: TransactionContext,
  ) {
    try {
      await this.client(context).idempotencyRecord.create({
        data: {
          actorId: input.actorId,
          operation: input.operation,
          key: input.key,
          requestDigest: input.requestDigest,
          condition: 'COMPLETED',
          resourceType: 'CALENDAR_VERSION_SHARE',
          resourceId: input.shareId,
          safeResult: input.safeResult as Prisma.InputJsonValue,
          encryptedReplay: Buffer.from(input.encryptedReplay),
          replayExpiresAt: input.replayExpiresAt,
          createdAt: input.now,
        },
      });
    } catch (error) {
      // The same actor+operation+key committed first: restart and replay it.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new ConcurrentVersionShare();
      throw error;
    }
  }
}
