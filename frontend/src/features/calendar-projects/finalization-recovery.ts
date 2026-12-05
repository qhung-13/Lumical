export type PendingFinalizationIntent = {
  actorId: string;
  projectId: string;
  version: number;
  body: { reviewedProjectVersion: number };
  key: string;
};

export type PreviewAcknowledgement = {
  actorId: string;
  projectId: string;
  reviewedProjectVersion: number;
};

const memoryIntents = new Map<string, PendingFinalizationIntent>();
const listeners = new Set<() => void>();
const scopeKey = (actorId: string, projectId: string) => `${encodeURIComponent(actorId)}:${encodeURIComponent(projectId)}`;
const intentStorageKey = (actorId: string, projectId: string) => `lumical:cr-s05:intent:${scopeKey(actorId, projectId)}`;
const acknowledgementStorageKey = (actorId: string, projectId: string) => `lumical:i08-p05:review:${scopeKey(actorId, projectId)}`;

function browserStorage(): Storage | undefined {
  try { return typeof window === 'undefined' ? undefined : window.sessionStorage; } catch { return undefined; }
}

export function subscribeFinalizationRecovery(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function notifyRecoveryChanged() { for (const listener of listeners) listener(); }

function validIntent(value: unknown, actorId: string, projectId: string): value is PendingFinalizationIntent {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const body = item.body;
  return item.actorId === actorId && item.projectId === projectId && Number.isSafeInteger(item.version) && Number(item.version) > 0 &&
    !!body && typeof body === 'object' && !Array.isArray(body) &&
    (body as Record<string, unknown>).reviewedProjectVersion === item.version && typeof item.key === 'string' && item.key.length >= 16 && item.key.length <= 200;
}

export function readPendingFinalizationIntent(actorId: string, projectId: string): PendingFinalizationIntent | null {
  if (!actorId || actorId === 'anonymous' || !projectId) return null;
  const scope = scopeKey(actorId, projectId);
  const storage = browserStorage();
  if (!storage) {
    const cached = memoryIntents.get(scope);
    return cached && validIntent(cached, actorId, projectId) ? cached : null;
  }
  try {
    const raw = storage.getItem(intentStorageKey(actorId, projectId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!validIntent(parsed, actorId, projectId)) return null;
    memoryIntents.set(scope, parsed);
    return parsed;
  } catch { return null; }
}

export function pendingFinalizationIntentSnapshot(actorId: string, projectId: string): string | null {
  const intent = readPendingFinalizationIntent(actorId, projectId);
  return intent ? JSON.stringify(intent) : null;
}

export function writePendingFinalizationIntent(intent: PendingFinalizationIntent): boolean {
  if (!validIntent(intent, intent.actorId, intent.projectId) || intent.actorId === 'anonymous') return false;
  memoryIntents.set(scopeKey(intent.actorId, intent.projectId), intent);
  try {
    const storage = browserStorage();
    if (!storage) throw new Error('Tab storage unavailable');
    storage.setItem(intentStorageKey(intent.actorId, intent.projectId), JSON.stringify(intent));
  } catch {
    memoryIntents.delete(scopeKey(intent.actorId, intent.projectId));
    notifyRecoveryChanged();
    return false;
  }
  notifyRecoveryChanged();
  return true;
}

export function clearPendingFinalizationIntent(actorId: string, projectId: string): void {
  memoryIntents.delete(scopeKey(actorId, projectId));
  try { browserStorage()?.removeItem(intentStorageKey(actorId, projectId)); } catch { /* storage may be unavailable */ }
  notifyRecoveryChanged();
}

export function writePreviewAcknowledgement(ack: PreviewAcknowledgement): void {
  if (!ack.actorId || ack.actorId === 'anonymous' || !ack.projectId || !Number.isSafeInteger(ack.reviewedProjectVersion) || ack.reviewedProjectVersion < 1) return;
  try { browserStorage()?.setItem(acknowledgementStorageKey(ack.actorId, ack.projectId), JSON.stringify(ack)); } catch { /* navigation guard remains disabled when storage is unavailable */ }
  notifyRecoveryChanged();
}

/** A terminal Preview read failure means the previously reviewed snapshot can no longer authorize handoff. */
export function clearPreviewAcknowledgement(actorId: string, projectId: string): void {
  if (!actorId || actorId === 'anonymous' || !projectId) return;
  try { browserStorage()?.removeItem(acknowledgementStorageKey(actorId, projectId)); } catch { /* storage may be unavailable */ }
  notifyRecoveryChanged();
}

export function previewAcknowledgementSnapshot(actorId: string, projectId: string): number | null {
  if (!actorId || actorId === 'anonymous' || !projectId) return null;
  try {
    const raw = browserStorage()?.getItem(acknowledgementStorageKey(actorId, projectId));
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const ack = value as Record<string, unknown>;
    return ack.actorId === actorId && ack.projectId === projectId && Number.isSafeInteger(ack.reviewedProjectVersion) && Number(ack.reviewedProjectVersion) > 0
      ? Number(ack.reviewedProjectVersion) : null;
  } catch { return null; }
}

export function hasPreviewAcknowledgement(actorId: string, projectId: string, reviewedProjectVersion: number): boolean {
  return Number.isSafeInteger(reviewedProjectVersion) && previewAcknowledgementSnapshot(actorId, projectId) === reviewedProjectVersion;
}

