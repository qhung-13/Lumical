'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProjectApiError, projectApi, projectKeys, projectPreviewOptions, projectVersionOptions, projectVersionPagesOptions, type VersionReceipt } from '../../api/projects';
import { Dialog } from '../../design-system/composites/dialog';
import { PublicShell } from '../../design-system/layouts/public-shell';
import { Button } from '../../design-system/primitives/button';
import { usePreferences } from '../../design-system/foundations/preferences-provider';
import { useIdentity } from '../identity/provider';
import { finalizationCopy } from './finalization-copy';
import { clearPendingFinalizationIntent, pendingFinalizationIntentSnapshot, previewAcknowledgementSnapshot, subscribeFinalizationRecovery, writePendingFinalizationIntent, type PendingFinalizationIntent } from './finalization-recovery';
import styles from './finalization.module.css';

type Intent = PendingFinalizationIntent;
const intentScope = (actorId: string, projectId: string) => `${actorId}:${projectId}`;
function newKey() { return crypto.randomUUID(); }
type FinalizationMessages = typeof finalizationCopy[keyof typeof finalizationCopy];
function errorMessage(error: unknown, copy: FinalizationMessages): string {
  if (!(error instanceof ProjectApiError)) return copy.unknown;
  if (error.status === 401) return copy.auth;
  if (error.status === 403) return copy.forbidden;
  if (error.status === 404) return copy.notFound;
  if (error.status === 412 || error.code === 'VERSION_CONFLICT') return copy.stale;
  if (error.status === 409) return error.code === 'FINALIZATION_NOT_READY' ? copy.notReady : error.code === 'IDEMPOTENCY_CONFLICT' ? copy.idempotencyConflict : copy.conflict;
  if (error.status === 422) return copy.validation;
  if (error.status === 428) return copy.precondition;
  if (error.status === 429) return copy.rateLimit;
  if (error.status >= 500 || error.retryable) return copy.unavailable;
  return copy.conflict;
}
function versionReadError(error: unknown, copy: FinalizationMessages): string {
  if (error instanceof ProjectApiError && error.status === 404) return copy.notFound;
  if (error instanceof ProjectApiError && error.status === 403) return copy.forbidden;
  return copy.pageError;
}

function PrivateVersionImage({ src, alt, unavailable }: { src: string; alt: string; unavailable: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className={styles.imageUnavailable} role="img" aria-label={unavailable}>{unavailable}</div>;
  return <Image src={src} alt={alt} width={400} height={300} unoptimized onError={() => setFailed(true)} />;
}

export function FinalizationWorkspace({ id, reviewedVersion }: { id: string; reviewedVersion: string | undefined }) {
  const { manager, state } = useIdentity(); const { locale } = usePreferences(); const copy = finalizationCopy[locale]; const queryClient = useQueryClient();
  const actorId = state.principal?.id ?? 'anonymous';
  const parsedVersion = reviewedVersion && /^[1-9]\d*$/.test(reviewedVersion) ? Number(reviewedVersion) : NaN;
  const api = useMemo(() => projectApi({ csrf: manager.csrfToken, epoch: manager.requestEpoch, unauthorized: manager.invalidate }), [manager]);
  const preview = useQuery({ ...projectPreviewOptions(actorId, id, api), enabled: state.phase === 'authenticated' });
  const scope = intentScope(actorId, id);
  const subscribe = useCallback((listener: () => void) => subscribeFinalizationRecovery(listener), []);
  const getIntentSnapshot = useCallback(() => state.phase === 'authenticated' ? pendingFinalizationIntentSnapshot(actorId, id) : null, [actorId, id, state.phase]);
  const serializedIntent = useSyncExternalStore(subscribe, getIntentSnapshot, () => null);
  const intent = useMemo(() => {
    if (!serializedIntent) return null;
    try { return JSON.parse(serializedIntent) as Intent; } catch { return null; }
  }, [serializedIntent]);
  const [dialogOpen, setDialogOpen] = useState(false); const [sending, setSending] = useState(false);
  const [receiptState, setReceiptState] = useState<{ scope: string; value: VersionReceipt | null }>({ scope, value: null });
  const receipt = receiptState.scope === scope ? receiptState.value : null;
  const [errorState, setErrorState] = useState<{ scope: string; value: string }>({ scope, value: '' });
  const error = errorState.scope === scope ? errorState.value : '';
  const [reviewGateState, setReviewGateState] = useState<{ scope: string; value: boolean }>({ scope, value: false });
  const requiresReview = reviewGateState.scope === scope && reviewGateState.value;
  const getAcknowledgementSnapshot = useCallback(() => state.phase === 'authenticated' ? previewAcknowledgementSnapshot(actorId, id) : null, [actorId, id, state.phase]);
  const acknowledgedVersion = useSyncExternalStore(subscribe, getAcknowledgementSnapshot, () => null);
  const reviewAcknowledged = state.phase === 'authenticated' && acknowledgedVersion === parsedVersion;
  const setIntent = (value: Intent | null) => {
    if (value) return writePendingFinalizationIntent(value);
    clearPendingFinalizationIntent(actorId, id);
    return true;
  };
  const setReceipt = (value: VersionReceipt | null) => setReceiptState({ scope, value });
  const setError = (value: string) => setErrorState({ scope, value });
  const sendingRef = useRef(false);
  const current = preview.data?.projectVersion === parsedVersion && preview.data.project.version === parsedVersion;
  const eligible = state.mutationReady && reviewAcknowledged && !requiresReview && preview.isSuccess && !preview.isError && !preview.isFetching && current &&
    preview.data?.project.status === 'WORKING' && preview.data.readiness.finalizationContentReady;
  const send = async (existing?: Intent) => {
    if (sendingRef.current || !preview.data || (!existing && !eligible) ||
        (existing && (existing.actorId !== actorId || existing.projectId !== id || existing.version !== parsedVersion))) return;
    const active = existing ?? { actorId, projectId: id, version: parsedVersion, body: { reviewedProjectVersion: parsedVersion }, key: newKey() };
    if (!setIntent(active)) { setDialogOpen(false); setError(copy.recoveryUnavailable); return; }
    sendingRef.current = true; setSending(true); setError(''); setDialogOpen(false);
    try {
      const result = await api.finalize(id, active.body, active.key, active.version);
      setReceipt(result); setIntent(null);
      await queryClient.invalidateQueries({ queryKey: projectKeys.versions(actorId, id) });
    } catch (cause) {
      const definiteRejection = cause instanceof ProjectApiError && (
        cause.status === 404 || cause.status === 412 || cause.status === 422 || cause.status === 428 ||
        (cause.status === 409 && cause.code !== 'IDEMPOTENCY_CONFLICT')
      );
      // Keep the same intent for auth failures, lost responses, rate limits
      // and transient server failures. Contract-defined 4xx rejections are final.
      if (definiteRejection || (cause instanceof ProjectApiError && cause.status === 409 && cause.code === 'IDEMPOTENCY_CONFLICT')) setIntent(null);
      setError(errorMessage(cause, copy));
      if (cause instanceof ProjectApiError && (cause.status === 412 || cause.code === 'VERSION_CONFLICT' || cause.status === 428)) {
        setReviewGateState({ scope, value: true });
        await preview.refetch();
      }
    } finally { sendingRef.current = false; setSending(false); }
  };
  const projectBack = `/projects/${encodeURIComponent(id)}`;
  return <PublicShell><div className={styles.page}>
    <Link className={styles.back} href={`${projectBack}/preview`}>← {copy.backPreview}</Link>
    <header className={styles.heading}><p className={styles.eyebrow}>LumiCal</p><h1>{copy.title}</h1><p>{copy.intro}</p></header>
    {state.phase === 'loading' && <p role="status">{copy.loading}</p>}
    {state.phase === 'unauthenticated' && <section className={styles.panel}><p>{copy.auth}</p><Link href={`/login?next=${encodeURIComponent(`/projects/${id}/finalize?reviewedProjectVersion=${reviewedVersion ?? ''}`)}`}>{copy.auth}</Link></section>}
    {state.phase === 'unavailable' && <p role="alert">{copy.loadError}</p>}
    {state.phase === 'authenticated' && (!Number.isSafeInteger(parsedVersion) || parsedVersion < 1) && <section className={styles.panel} role="alert"><p>{copy.mismatch}</p><Link href={`${projectBack}/preview`}>{copy.backPreview}</Link></section>}
    {state.phase === 'authenticated' && Number.isSafeInteger(parsedVersion) && parsedVersion > 0 && preview.isPending && <p role="status">{copy.loading}</p>}
    {state.phase === 'authenticated' && preview.isError && <section className={styles.panel} role="alert"><p>{errorMessage(preview.error, copy)}</p><Button onClick={() => void preview.refetch()}>{copy.refresh}</Button></section>}
    {state.phase === 'authenticated' && preview.data && !receipt && <>
      <section className={styles.panel} aria-labelledby="finalization-project-title"><h2 id="finalization-project-title">{preview.data.project.title}</h2>
        <p>{preview.data.project.recipientName} · {preview.data.project.year}</p><p className={styles.revision}>{copy.revision(preview.data.projectVersion)}</p>
        {!current && <p role="alert">{copy.mismatch}</p>}
        {current && preview.data.project.status === 'ARCHIVED' && <p role="alert">{copy.archived}</p>}
        {current && preview.data.project.status === 'WORKING' && !preview.data.readiness.finalizationContentReady && <p role="status">{copy.readiness}</p>}
      </section>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {requiresReview && <p role="status">{copy.mismatch} <Link href={`${projectBack}/preview`}>{copy.backPreview}</Link></p>}
      {!reviewAcknowledged && current && <p role="status">{copy.reviewRequired} <Link href={`${projectBack}/preview`}>{copy.backPreview}</Link></p>}
      {intent && intent.actorId === actorId && intent.projectId === id && <section className={styles.panel} aria-live="polite">
        {intent.version === parsedVersion ? <><p>{copy.unknown}</p><Button disabled={sending} loading={sending} loadingLabel={copy.sending} onClick={() => void send(intent)}>{copy.retry}</Button></> : <>
          <p>{copy.previousIntent(intent.version)}</p><Link className={styles.linkButton} href={`${projectBack}/finalize?reviewedProjectVersion=${intent.version}`}>{copy.retry}</Link>
        </>}
      </section>}
      <div className={styles.actions}>
        <Button variant="primary" disabled={!eligible || sending || !!intent} onClick={() => setDialogOpen(true)}>{copy.confirm}</Button>
        <Link className={styles.linkButton} href={projectBack}>{copy.backProject}</Link>
        <Link className={styles.linkButton} href={`${projectBack}/versions`}>{copy.versions}</Link>
      </div>
    </>}
    {sending && <p role="status">{copy.pending}</p>}
    {receipt && <section className={styles.panel} role="status"><h2>{copy.success}</h2><dl className={styles.receipt}>
      <div><dt>versionId</dt><dd>{receipt.versionId}</dd></div><div><dt>projectId</dt><dd>{receipt.projectId}</dd></div>
      <div><dt>{copy.versionNumber(receipt.versionNumber)}</dt><dd>{receipt.versionNumber}</dd></div><div><dt>{copy.sourceRevision(receipt.sourceProjectRevision)}</dt><dd>{receipt.sourceProjectRevision}</dd></div>
      <div><dt>{copy.reviewedRevision(receipt.reviewedProjectVersion)}</dt><dd>{receipt.reviewedProjectVersion}</dd></div><div><dt>{copy.createdAt}</dt><dd><time dateTime={receipt.createdAt}>{receipt.createdAt}</time></dd></div>
    </dl><div className={styles.actions}><Link className={styles.linkButton} href={`${projectBack}/versions/${receipt.versionId}`}>{copy.open}</Link><Link className={styles.linkButton} href={`${projectBack}/versions`}>{copy.versions}</Link><Link className={styles.linkButton} href={projectBack}>{copy.backProject}</Link></div></section>}
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen} title={copy.dialogTitle} description={copy.dialogDescription(parsedVersion)} cancelLabel={copy.cancel}
      confirmLabel={copy.submit} disabled={sending} onConfirm={() => void send()} />
  </div></PublicShell>;
}

export function VersionListWorkspace({ id }: { id: string }) {
  const { manager, state } = useIdentity(); const { locale } = usePreferences(); const copy = finalizationCopy[locale]; const actorId = state.principal?.id ?? 'anonymous';
  const api = useMemo(() => projectApi({ csrf: manager.csrfToken, epoch: manager.requestEpoch, unauthorized: manager.invalidate }), [manager]);
  const query = useInfiniteQuery({ ...projectVersionPagesOptions(actorId, id, 20, api), enabled: state.phase === 'authenticated' });
  const back = `/projects/${encodeURIComponent(id)}`;
  return <PublicShell><div className={styles.page}><Link className={styles.back} href={back}>← {copy.back}</Link><header className={styles.heading}><h1>{copy.listTitle}</h1><p>{copy.listIntro}</p></header>
    {state.phase === 'loading' && <p role="status">{copy.loading}</p>}{state.phase === 'unauthenticated' && <p role="alert">{copy.auth}</p>}
    {state.phase === 'authenticated' && query.isPending && <p role="status">{copy.loading}</p>}
    {state.phase === 'authenticated' && query.isError && <section role="alert"><p>{versionReadError(query.error, copy)}</p><Button onClick={() => void query.refetch()}>{copy.retryLoad}</Button></section>}
    {state.phase === 'authenticated' && query.data && <><ol className={styles.versionList}>{query.data.pages.every(page => page.data.length === 0) && <li>{copy.empty}</li>}{query.data.pages.flatMap(page => page.data).map(item => <li key={item.versionId}><Link href={`${back}/versions/${item.versionId}`}>
      <strong>{copy.versionNumber(item.versionNumber)}</strong><span>{copy.sourceRevision(item.sourceProjectRevision)}</span><time dateTime={item.createdAt}>{item.createdAt}</time>
    </Link></li>)}</ol>{query.hasNextPage && <Button disabled={query.isFetchingNextPage} loading={query.isFetchingNextPage} loadingLabel={copy.loadingMore} onClick={() => void query.fetchNextPage()}>{copy.loadMore}</Button>}</>}
  </div></PublicShell>;
}

export function VersionDetailWorkspace({ id, versionId }: { id: string; versionId: string }) {
  const { manager, state } = useIdentity(); const { locale } = usePreferences(); const copy = finalizationCopy[locale]; const actorId = state.principal?.id ?? 'anonymous';
  const api = useMemo(() => projectApi({ csrf: manager.csrfToken, epoch: manager.requestEpoch, unauthorized: manager.invalidate }), [manager]);
  const query = useQuery({ ...projectVersionOptions(actorId, id, versionId, api), enabled: state.phase === 'authenticated' });
  const back = `/projects/${encodeURIComponent(id)}`;
  return <PublicShell><div className={styles.page}><Link className={styles.back} href={`${back}/versions`}>← {copy.backList}</Link>
    {state.phase === 'loading' && <p role="status">{copy.loading}</p>}{state.phase === 'unauthenticated' && <p role="alert">{copy.auth}</p>}
    {state.phase === 'authenticated' && query.isPending && <p role="status">{copy.loading}</p>}
    {state.phase === 'authenticated' && query.isError && <section role="alert"><p>{versionReadError(query.error, copy)}</p><Button onClick={() => void query.refetch()}>{copy.retryLoad}</Button></section>}
    {state.phase === 'authenticated' && query.data && <article className={styles.snapshot}><header className={styles.heading}><h1>{query.data.title}</h1><p>{query.data.recipientName} · {query.data.year}</p>
      <p>{copy.versionNumber(query.data.versionNumber)} · {copy.sourceRevision(query.data.sourceProjectRevision)}</p><p>{copy.reviewedRevision(query.data.reviewedProjectVersion)}</p></header>
      <dl className={styles.receipt}><div><dt>versionId</dt><dd>{query.data.versionId}</dd></div><div><dt>projectId</dt><dd>{query.data.projectId}</dd></div><div><dt>{copy.template}</dt><dd>{query.data.template.revisionId} · #{query.data.template.revisionNumber}</dd></div><div><dt>{copy.preset}</dt><dd>{query.data.template.name?.[locale] ?? query.data.template.presetId}</dd></div><div><dt>{copy.createdAt}</dt><dd><time dateTime={query.data.createdAt}>{query.data.createdAt}</time></dd></div></dl>
      <ol className={styles.months}>{query.data.months.map(month => <li key={month.monthNumber}><h2>{copy.month(month.monthNumber)}</h2><p>{month.caption || copy.noCaption}</p>
        {month.images.length ? <ol className={styles.images}>{month.images.map(image => <li key={image.referenceId}><PrivateVersionImage src={image.contentPath} alt={image.altText ?? ''} unavailable={copy.imageUnavailable} />{image.altText && <span>{image.altText}</span>}</li>)}</ol> : <p>{copy.noImages}</p>}</li>)}</ol>
      <section><h2>{copy.dates}</h2>{query.data.specialDates.length ? <ul>{query.data.specialDates.map(event => <li key={event.id}><time dateTime={event.date}>{event.date}</time> — {event.title}{event.note ? `: ${event.note}` : ''}</li>)}</ul> : <p>{copy.noDates}</p>}</section>
      <section><h2>{copy.ar}</h2><p>{copy.arMonth(query.data.ar.monthNumber)}</p><p>{query.data.ar.reveal.readableText}</p></section>
      <div className={styles.actions}><Link className={styles.linkButton} href={back}>{copy.working}</Link><Link className={styles.linkButton} href={`${back}/versions`}>{copy.backList}</Link></div>
    </article>}
  </div></PublicShell>;
}
