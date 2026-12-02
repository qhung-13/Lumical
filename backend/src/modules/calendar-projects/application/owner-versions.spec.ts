import type { TransactionContext } from '../../../platform/database/application/transactions';
import { ActiveAccounts } from '../../identity/application/ports';
import type { ActiveAccountPrincipal } from '../../identity/domain/identity';
import { OwnerVersions } from './owner-versions';
import { ProjectRepository, type ProjectRecord } from './project-repository';
import { CreateFinalization } from './create-finalization';
import { RetainedMediaStage } from './retained-media-stage';
import { MediaContent } from '../../media/application/owner-media';
import type {
  VersionDetailRecord,
  VersionReceiptRecord,
  VersionRepository,
} from './version-repository';

const actor: ActiveAccountPrincipal = {
  kind: 'account',
  id: 'owner',
  role: 'USER',
  accountStatus: 'ACTIVE',
};
const project = {
  id: '11111111-2222-4333-8444-555555555555',
  ownerId: actor.id,
  version: 7,
  status: 'WORKING',
  title: 'A year of memories',
  recipientName: 'Bà ngoại',
  year: 2027,
  stylePresetId: 'classic',
  baselineNameVi: 'Mẫu',
  baselineNameEn: 'Design',
  baselineStyle: { version: 1, type: 'PHOTO_FOCUS', monthCount: 12, maxImagesPerMonth: 4 },
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
} as ProjectRecord;

const receipt: VersionReceiptRecord = {
  versionId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
  projectId: project.id,
  versionNumber: 2,
  sourceProjectRevision: 7,
  reviewedProjectVersion: 7,
  createdAt: new Date('2026-11-30T00:00:00.000Z'),
};

const detail: VersionDetailRecord = {
  ...receipt,
  snapshotFormatVersion: 1,
  title: 'A year of memories',
  year: 2027,
  recipientName: 'Bà ngoại',
  template: {
    revisionId: 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff',
    revisionNumber: 3,
    nameVi: 'Lịch mùa xuân',
    nameEn: 'Spring calendar',
    layout: { version: 1, type: 'PHOTO_FOCUS', monthCount: 12, maxImagesPerMonth: 4 },
    style: { version: 1, type: 'CLASSIC' },
    presetId: 'classic',
  },
  months: Array.from({ length: 12 }, (_, index) => ({
    monthNumber: index + 1,
    caption: null,
    images:
      index === 0
        ? [
            {
              referenceId: 'cccccccc-dddd-4eee-8fff-000000000001',
              position: 0,
              crop: null,
              altText: 'Original photo',
            },
          ]
        : [],
  })),
  specialDates: [
    { id: 'dddddddd-eeee-4fff-8000-000000000001', date: '2027-03-14', title: 'Sinh nhật', note: null },
  ],
  ar: {
    monthNumber: 1,
    targetId: 'eeeeeeee-ffff-4000-8001-000000000001',
    revealReferenceId: 'cccccccc-dddd-4eee-8fff-000000000002',
    revealCategory: 'IMAGE',
    readableText: 'Original fallback',
  },
};

function setup(overrides: Partial<Record<string, unknown>> = {}) {
  const auth = jest.fn(
    async (
      _request: unknown,
      _mutation: boolean,
      work: (actor: ActiveAccountPrincipal, context: TransactionContext) => Promise<unknown>,
    ) => work(actor, { scope: Symbol('test-transaction') } as unknown as TransactionContext),
  );
  const find = jest.fn().mockResolvedValue(project);
  const listVersions = jest.fn().mockResolvedValue([receipt]);
  const findVersion = jest.fn().mockResolvedValue(detail);
  const findReference = jest.fn().mockResolvedValue(null);
  const findArtifact = jest.fn().mockResolvedValue(null);
  const service = new OwnerVersions(
    { withActiveAccount: auth } as unknown as ActiveAccounts,
    { find } as unknown as ProjectRepository,
    { listVersions, findVersion, findReference, findArtifact } as unknown as VersionRepository,
    {} as CreateFinalization,
    {} as RetainedMediaStage,
    {} as MediaContent,
  );
  return { service, find, listVersions, findVersion, findReference, findArtifact, ...overrides };
}

describe('OwnerVersions read projections', () => {
  it('maps the captured template names into the bilingual DTO shape', async () => {
    const { service } = setup();
    const view = await service.detail(project.id, receipt.versionId, {} as never);
    expect(view.template).toEqual({
      revisionId: detail.template.revisionId,
      revisionNumber: 3,
      name: { vi: 'Lịch mùa xuân', en: 'Spring calendar' },
      layout: detail.template.layout,
      style: detail.template.style,
      presetId: 'classic',
    });
  });

  it('projects exactly twelve ordered Months and version-scoped content paths', async () => {
    const { service } = setup();
    const view = await service.detail(project.id, receipt.versionId, {} as never);
    expect(view.months).toHaveLength(12);
    expect(view.months.map((month) => month.monthNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(view.months[0].images[0].contentPath).toBe(
      `/api/v1/projects/${project.id}/versions/${receipt.versionId}/media/${detail.months[0].images[0].referenceId}/content`,
    );
    expect(view.months.slice(1).every((month) => month.images.length === 0)).toBe(true);
    expect(view.ar.target.artifactPath).toBe(
      `/api/v1/projects/${project.id}/versions/${receipt.versionId}/ar/targets/${detail.ar.targetId}/artifact`,
    );
    expect(view.ar.reveal.contentPath).toBe(
      `/api/v1/projects/${project.id}/versions/${receipt.versionId}/media/${detail.ar.revealReferenceId}/content`,
    );
  });

  it('never projects provider bindings, digests or grant state', async () => {
    const { service } = setup();
    const view = await service.detail(project.id, receipt.versionId, {} as never);
    const json = JSON.stringify(view);
    expect(json).not.toMatch(
      /storageKey|storageGeneration|contentHash|artifact_digest|ownerId|uploadIntentId|credential|generation|order/i,
    );
    expect(Object.keys(view).sort()).toEqual([
      'ar',
      'createdAt',
      'months',
      'projectId',
      'recipientName',
      'reviewedProjectVersion',
      'snapshotFormatVersion',
      'sourceProjectRevision',
      'specialDates',
      'template',
      'title',
      'versionId',
      'versionNumber',
      'year',
    ]);
  });

  it('answers the same safe 404 for unknown and foreign Project scopes', async () => {
    const notFound = setup();
    notFound.find.mockResolvedValue(null);
    await expect(
      notFound.service.detail(project.id, receipt.versionId, {} as never),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(notFound.service.list(project.id, {}, {} as never)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });

    const foreign = setup();
    foreign.find.mockImplementation(async (ownerId: string) =>
      ownerId === actor.id ? null : null,
    );
    await expect(
      foreign.service.list(project.id, {}, {} as never),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    foreign.findVersion.mockResolvedValue(null);
    await expect(
      foreign.service.detail(project.id, receipt.versionId, {} as never),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('maps list rows to receipts with a null cursor on the final page', async () => {
    const { service, listVersions } = setup();
    const page = await service.list(project.id, { limit: 20 }, {} as never);
    expect(page.data).toEqual([
      {
        versionId: receipt.versionId,
        projectId: project.id,
        versionNumber: 2,
        sourceProjectRevision: 7,
        reviewedProjectVersion: 7,
        createdAt: '2026-11-30T00:00:00.000Z',
      },
    ]);
    expect(page.meta).toEqual({ nextCursor: null, hasMore: false });
    expect(listVersions).toHaveBeenCalledWith(
      actor.id,
      project.id,
      undefined,
      21,
      expect.anything(),
    );
  });

  it('rejects out-of-bounds paging before touching the repository', async () => {
    const { service, listVersions } = setup();
    await expect(service.list(project.id, { limit: 0 }, {} as never)).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      field: 'limit',
    });
    await expect(
      service.list(project.id, { cursor: 'not-a-cursor' }, {} as never),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED', field: 'cursor' });
    expect(listVersions).not.toHaveBeenCalled();
  });
});
