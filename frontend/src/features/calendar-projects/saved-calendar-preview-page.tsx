'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ProjectApiError, projectApi, projectPreviewOptions } from '../../api/projects';
import { Button } from '../../design-system/primitives/button';
import { PublicShell } from '../../design-system/layouts/public-shell';
import { usePreferences } from '../../design-system/foundations/preferences-provider';
import { useIdentity } from '../identity/provider';
import { projectCopy } from './copy';
import { savedCalendarPreviewFromDto } from './saved-calendar-preview-model';
import { savedCalendarPreviewCopy } from './saved-calendar-preview-copy';
import { SavedCalendarPreview } from './saved-calendar-preview';
import styles from './projects.module.css';
import { clearPreviewAcknowledgement } from './finalization-recovery';

export function SavedCalendarPreviewPage({ id }: { id: string }) {
  const { manager, state } = useIdentity();
  const { locale } = usePreferences();
  const copy = projectCopy[locale];
  const previewCopy = savedCalendarPreviewCopy[locale];
  const actorId = state.principal?.id ?? 'anonymous';
  const previousAuthenticatedActor = useRef<string | null>(null);
  const api = useMemo(() => projectApi({ csrf: manager.csrfToken, epoch: manager.requestEpoch, unauthorized: () => {
    // SessionManager cancels private queries while invalidating the session. Clear the
    // review before that cancellation can prevent the 401 from reaching query state.
    if (actorId !== 'anonymous') clearPreviewAcknowledgement(actorId, id);
    return manager.invalidate();
  } }), [actorId, id, manager]);
  const query = useQuery({ ...projectPreviewOptions(actorId, id, api), enabled: state.phase === 'authenticated' });
  const errorStatus = query.error instanceof ProjectApiError ? query.error.status : undefined;
  useEffect(() => {
    if (state.phase === 'authenticated' && actorId !== 'anonymous') {
      previousAuthenticatedActor.current = actorId;
    } else if (state.phase === 'unauthenticated') {
      // A session bootstrap can cancel the failed Preview query before its 401 reaches
      // the query error state. Drop that actor's acknowledgement at the confirmed logout.
      const previousActor = previousAuthenticatedActor.current;
      if (previousActor) clearPreviewAcknowledgement(previousActor, id);
      previousAuthenticatedActor.current = null;
    }
  }, [actorId, id, state.phase]);
  useEffect(() => {
    // Terminal read failures invalidate the snapshot the owner acknowledged. A later
    // successful refresh must require a fresh review before enabling the handoff.
    if (query.isError && [403, 404, 412].includes(errorStatus ?? 0)) {
      if (actorId !== 'anonymous') clearPreviewAcknowledgement(actorId, id);
    }
  }, [actorId, errorStatus, id, query.isError, state.phase]);
  const conflict = errorStatus === 412;
  const stale = query.isError && !!query.data && errorStatus !== undefined && errorStatus >= 500;
  const back = `/projects/${encodeURIComponent(id)}`;
  return <PublicShell><div className={styles.page}>
    <Link className={styles.back} href={back}>← {copy.detail}</Link>
    {state.phase === 'loading' && <p role="status">{copy.loading}</p>}
    {state.phase === 'unavailable' && <p role="alert">{copy.detailError}</p>}
    {state.phase === 'unauthenticated' && <section className={styles.panel}>
      <p>{copy.signIn}</p><Link href={`/login?next=${encodeURIComponent(`${back}/preview`)}`}>{copy.signIn}</Link>
    </section>}
    {state.phase === 'authenticated' && query.isPending && <p role="status">{copy.loading}</p>}
    {state.phase === 'authenticated' && query.isError && <section className={styles.panel} role={errorStatus === 404 ? 'status' : 'alert'}>
      <p>{conflict ? previewCopy.versionConflict : errorStatus === 404 ? copy.notFound : errorStatus === 403 ? previewCopy.accessDenied : stale ? previewCopy.staleSnapshot : copy.detailError}</p>
      <Button disabled={query.isFetching} onClick={() => void query.refetch()}>{conflict ? previewCopy.refreshPreview : copy.retry}</Button>
    </section>}
    {state.phase === 'authenticated' && query.data && (!query.isError || stale) && <SavedCalendarPreview key={`${actorId}:${manager.requestEpoch()}:${id}`}
      snapshot={savedCalendarPreviewFromDto(query.data)} locale={locale} actorId={actorId}
      canReview={state.mutationReady && query.isSuccess && !query.isFetching} />}
  </div></PublicShell>;
}
