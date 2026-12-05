import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectApiError } from '../../api/projects';
import { writePreviewAcknowledgement } from './finalization-recovery';
import { FinalizationWorkspace, VersionDetailWorkspace, VersionListWorkspace } from './finalization-workspace';

const mocks = vi.hoisted(() => ({
  api: { preview: vi.fn(), finalize: vi.fn(), versions: vi.fn(), version: vi.fn() },
  actorId: 'actor-test', locale: 'en' as 'en' | 'vi', push: vi.fn(),
}));
vi.mock('../../api/projects', async importOriginal => {
  const actual = await importOriginal<typeof import('../../api/projects')>();
  return { ...actual, projectApi: () => mocks.api };
});
vi.mock('../identity/provider', () => ({ useIdentity: () => ({ manager: { csrfToken: () => 'csrf', requestEpoch: () => 1, invalidate: vi.fn() }, state: {
  phase: 'authenticated', principal: { id: mocks.actorId, email: 'owner@example.test', role: 'USER', accountStatus: 'ACTIVE' }, mutationReady: true,
} }) }));
vi.mock('../../design-system/foundations/preferences-provider', () => ({ usePreferences: () => ({ locale: mocks.locale, theme: 'light' }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, replace: vi.fn() }), usePathname: () => '/projects/test/finalize' }));

const projectId = '11111111-1111-4111-8111-111111111111';
const versionId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const preview = { projectVersion: 7, project: { id: projectId, version: 7, title: 'Family calendar', year: 2027, recipientName: 'Mina', status: 'WORKING', stylePresetId: 'classic',
  baseline: { name: { vi: 'Mẫu', en: 'Design' }, layout: { version: 1, type: 'PHOTO_FOCUS', monthCount: 12, maxImagesPerMonth: 4 } }, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  months: Array.from({ length: 12 }, (_, index) => ({ monthNumber: index + 1, caption: null, images: [] })), specialDates: [],
  readiness: { previewReady: true, arReady: true, finalizationContentReady: true, orderReady: false, issues: { preview: [], ar: [], order: [] } } };
const receipt = { versionId, projectId, versionNumber: 3, sourceProjectRevision: 7, reviewedProjectVersion: 7, createdAt: '2026-12-01T10:00:00.000Z' };
const version = { ...receipt, snapshotFormatVersion: 1, title: 'Family calendar', year: 2027, recipientName: 'Mina',
  template: { revisionId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', revisionNumber: 2, name: { vi: 'Mẫu', en: 'Design' }, layout: { version: 1, type: 'PHOTO_FOCUS' }, style: { version: 1, type: 'CLASSIC' }, presetId: 'classic' },
  months: Array.from({ length: 12 }, (_, index) => ({ monthNumber: index + 1, caption: null, images: index === 0 ? [{ referenceId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', position: 0, crop: { zoom: 1.2 }, altText: 'A saved photo', contentPath: `/api/v1/projects/${projectId}/versions/${versionId}/media/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee/content` }] : [] })), specialDates: [],
  ar: { monthNumber: 1, target: { targetId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', artifactPath: `/api/v1/projects/${projectId}/versions/${versionId}/ar/targets/cccccccc-cccc-4ccc-8ccc-cccccccccccc/artifact` },
    reveal: { referenceId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', mediaCategory: 'IMAGE', contentPath: `/api/v1/projects/${projectId}/versions/${versionId}/media/dddddddd-dddd-4ddd-8ddd-dddddddddddd/content`, readableText: 'A happy day' } } };
function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')); };
  mocks.api.preview.mockResolvedValue(preview); mocks.api.finalize.mockReset(); mocks.api.versions.mockReset(); mocks.api.version.mockReset();
  mocks.actorId = 'actor-test'; mocks.locale = 'en'; mocks.push.mockClear();
  sessionStorage.clear();
  writePreviewAcknowledgement({ actorId: mocks.actorId, projectId, reviewedProjectVersion: 7 });
});
afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks(); });

describe('CR-S05 Finalization and owner versions', () => {
  it('requires explicit confirmation and retries a lost response with the exact same body and key', async () => {
    const user = userEvent.setup();
    mocks.api.finalize.mockRejectedValueOnce(new TypeError('connection lost')).mockResolvedValueOnce(receipt);
    const firstView = renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    expect(await screen.findByText('Saved Project revision 7')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Finalize this revision' }));
    expect(screen.getByRole('dialog', { name: 'Create this saved version?' })).toBeVisible();
    expect(mocks.api.finalize).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create version' }));
    expect(await screen.findByRole('button', { name: 'Retry the same request' })).toBeVisible();
    const originalCall = mocks.api.finalize.mock.calls[0];
    firstView.unmount();
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    expect(await screen.findByRole('button', { name: 'Retry the same request' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry the same request' }));
    await screen.findByRole('heading', { name: 'A durable version was created.' });
    expect(mocks.api.finalize).toHaveBeenCalledTimes(2);
    expect(mocks.api.finalize.mock.calls[1]).toEqual(originalCall);
    expect(mocks.api.finalize.mock.calls[0]).toEqual([projectId, { reviewedProjectVersion: 7 }, expect.any(String), 7]);
    expect(screen.getByText(versionId)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Continue editing the Working Project' })).toHaveAttribute('href', `/projects/${projectId}`);
  });

  it('keeps the unresolved intent through an authorization failure and retries the same key after reauthentication', async () => {
    const user = userEvent.setup();
    mocks.api.finalize.mockRejectedValueOnce(new ProjectApiError('UNAUTHENTICATED', 401)).mockResolvedValueOnce(receipt);
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    await screen.findByText('Saved Project revision 7');
    await user.click(screen.getByRole('button', { name: 'Finalize this revision' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create version' }));
    expect(await screen.findByRole('button', { name: 'Retry the same request' })).toBeVisible();
    const originalCall = mocks.api.finalize.mock.calls[0];
    await user.click(screen.getByRole('button', { name: 'Retry the same request' }));
    await screen.findByRole('heading', { name: 'A durable version was created.' });
    expect(mocks.api.finalize.mock.calls[1]).toEqual(originalCall);
  });

  it('does not submit when the browser cannot persist an intent for reload recovery', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Storage denied', 'SecurityError'); });
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    await screen.findByText('Saved Project revision 7');
    await user.click(screen.getByRole('button', { name: 'Finalize this revision' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create version' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Finalization was not sent/i);
    expect(mocks.api.finalize).not.toHaveBeenCalled();
  });

  it('blocks a direct Finalization URL unless the exact actor, Project and revision were acknowledged in Preview', async () => {
    sessionStorage.clear();
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    expect(await screen.findByText(/Review and confirm this exact saved revision in Preview/i)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Finalize this revision' })).toBeDisabled();
    expect(mocks.api.finalize).not.toHaveBeenCalled();
  });

  it.each([
    ['another actor', 'actor-other', projectId, 7],
    ['another Project', 'actor-test', '22222222-2222-4222-8222-222222222222', 7],
    ['an old revision', 'actor-test', projectId, 6],
  ] as const)('rejects an acknowledgement bound to %s', async (_label, actorId, ackProjectId, versionNumber) => {
    sessionStorage.clear();
    writePreviewAcknowledgement({ actorId, projectId: ackProjectId, reviewedProjectVersion: versionNumber });
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    expect(await screen.findByRole('button', { name: 'Finalize this revision' })).toBeDisabled();
    expect(mocks.api.finalize).not.toHaveBeenCalled();
  });

  it('does not reuse an acknowledgement when the displayed Preview revision has changed', async () => {
    mocks.api.preview.mockResolvedValue({ ...preview, projectVersion: 8, project: { ...preview.project, version: 8 } });
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="8" />);
    expect(await screen.findByText(/Review and confirm this exact saved revision in Preview/i)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Finalize this revision' })).toBeDisabled();
    expect(mocks.api.finalize).not.toHaveBeenCalled();
  });

  it('does not submit a stale handoff and requires the matching Preview revision', async () => {
    mocks.api.preview.mockResolvedValue({ ...preview, projectVersion: 8, project: { ...preview.project, version: 8 } });
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    expect(await screen.findByText(/revision you reviewed is no longer current/i)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Finalize this revision' })).toBeDisabled();
    expect(mocks.api.finalize).not.toHaveBeenCalled();
  });

  it('refreshes Preview after a 412 and does not retry the stale intent', async () => {
    const user = userEvent.setup();
    mocks.api.finalize.mockRejectedValueOnce(new ProjectApiError('VERSION_CONFLICT', 412));
    mocks.api.preview.mockResolvedValueOnce(preview).mockResolvedValueOnce(preview);
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    await screen.findByText('Saved Project revision 7');
    await user.click(screen.getByRole('button', { name: 'Finalize this revision' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create version' }));
    expect(await screen.findByText(/Project changed after review/i)).toBeVisible();
    await waitFor(() => expect(mocks.api.preview).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('button', { name: 'Finalize this revision' })).toBeDisabled();
    expect(mocks.api.finalize).toHaveBeenCalledTimes(1);
  });

  it('shows a specific 409 idempotency conflict and requires explicit confirmation for a new intent', async () => {
    const user = userEvent.setup();
    mocks.api.finalize.mockRejectedValueOnce(new ProjectApiError('IDEMPOTENCY_CONFLICT', 409)).mockResolvedValueOnce(receipt);
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    await screen.findByText('Saved Project revision 7');
    await user.click(screen.getByRole('button', { name: 'Finalize this revision' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create version' }));
    expect(await screen.findByText(/request key conflicts with another request/i)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Retry the same request' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Finalize this revision' }));
    expect(mocks.api.finalize).toHaveBeenCalledTimes(1);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create version' }));
    await screen.findByText('A durable version was created.');
    expect(mocks.api.finalize).toHaveBeenCalledTimes(2);
    expect(mocks.api.finalize.mock.calls[0][2]).not.toBe(mocks.api.finalize.mock.calls[1][2]);
  });

  it('shows version list and read-only saved detail with empty Special Dates', async () => {
    mocks.api.versions.mockResolvedValue({ data: [receipt], meta: { nextCursor: null, hasMore: false } });
    mocks.api.version.mockResolvedValue(version);
    const { rerender } = renderWithQuery(<VersionListWorkspace id={projectId} />);
    expect(await screen.findByRole('link', { name: /Version 3/ })).toHaveAttribute('href', `/projects/${projectId}/versions/${versionId}`);
    rerender(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><VersionDetailWorkspace id={projectId} versionId={versionId} /></QueryClientProvider>);
    expect(await screen.findByText('A happy day')).toBeVisible();
    const savedImage = screen.getByAltText('A saved photo');
    expect(savedImage).toHaveAttribute('src', expect.stringContaining('/api/v1/projects/'));
    fireEvent.error(savedImage!);
    expect(screen.getByRole('img', { name: 'Private saved image unavailable' })).toBeVisible();
    expect(screen.getByText('No Special Dates in this version.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Working Project' })).toHaveAttribute('href', `/projects/${projectId}`);
  });

  it('offers retry after a version list read failure', async () => {
    const user = userEvent.setup();
    mocks.api.versions.mockRejectedValueOnce(new ProjectApiError('NOT_FOUND', 404))
      .mockResolvedValueOnce({ data: [receipt], meta: { nextCursor: null, hasMore: false } });
    renderWithQuery(<VersionListWorkspace id={projectId} />);
    expect(await screen.findByText('This Project was not found.')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: /Version 3/ })).toBeVisible();
  });

  it('localizes the confirmation and durable result labels in Vietnamese', async () => {
    const user = userEvent.setup(); mocks.locale = 'vi'; mocks.api.finalize.mockResolvedValue(receipt);
    renderWithQuery(<FinalizationWorkspace id={projectId} reviewedVersion="7" />);
    await screen.findByText('Project đã lưu phiên bản 7');
    await user.click(screen.getByRole('button', { name: 'Xác nhận hoàn tất phiên bản này' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tạo phiên bản' }));
    expect(await screen.findByText('Đã tạo phiên bản bền vững.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Tiếp tục chỉnh sửa Project đang làm' })).toBeVisible();
  });
});
