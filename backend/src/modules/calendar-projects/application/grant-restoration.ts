/**
 * CR-S04 Phase 5 — typed interface port for I11 recipient-sharing grants.
 *
 * Contracts only: this file declares no implementation, no Nest provider, no
 * migration and no route. I11 (recipient sharing) owns every behaviour below;
 * CR-S04 only records the boundaries this workstream must not cross:
 *
 *  - Capturing a Finalization never creates, rotates or restores a grant.
 *    `RecipientShare` rows stay at zero for the whole CR-S04 surface.
 *  - Version reads (receipt, list, detail, retained bytes) are owner-scoped
 *    and carry no grant state; a future recipient scope is a separate
 *    authorization path built on this port, not an extension of these routes.
 *  - A revoked credential is never resurrected: restoration always advances
 *    the generation, so every previously issued secret stays dead.
 *
 * The shapes mirror the I11 plan (P01 grant/generation security, P02 secret
 * exchange/lease) and the existing `RecipientShare` / `RecipientAccessSession`
 * tables, which stay untouched by CR-S04.
 */

/** Which retained Version a grant may serve, resolved by the owner side. */
export interface GrantedVersionScope {
  readonly shareId: string;
  readonly orderId: string;
  readonly versionId: string;
  /** Positive and strictly increasing per grant; rotation invalidates the old one. */
  readonly generation: number;
}

/** Lifecycle of one owner grant. Revocation is terminal for its generation. */
export type GrantLifecycle =
  | 'ACTIVE'
  | 'REVOKED'
  | 'SUSPENDED'
  | 'RESTORED';

/**
 * Durable grant record as I11 exposes it to this boundary. The digest is a
 * keyed one-way value: neither this port nor any CR-S04 DTO may carry the
 * raw secret, its digest, or any provider URL.
 */
export interface GrantRecord {
  readonly scope: GrantedVersionScope;
  readonly lifecycle: GrantLifecycle;
  readonly generation: number;
  readonly credentialDigest?: string;
  readonly revokedAt?: string;
  readonly restoredAt?: string;
  readonly restorationReason?: string;
}

/** A grant request rejected before any state change. */
export type GrantRejection =
  | 'NOT_ELIGIBLE' // unpaid, archived-first, or missing source Project
  | 'NOT_FOUND' // unknown share/order/version scope
  | 'CONFLICT' // stale generation or already-active credential
  | 'REVOCATION_IS_TERMINAL'; // an attempt to resurrect a revoked generation

export type GrantResult =
  | { readonly kind: 'GRANTED'; readonly record: GrantRecord }
  | { readonly kind: 'REJECTED'; readonly reason: GrantRejection };

/**
 * The I11 port CR-S04 prepares against. Every method is fail-closed: an
 * unknown scope, a stale generation or an ineligible source answers
 * `REJECTED` and changes nothing. I11 implements these; CR-S04 never does.
 */
export interface GrantRestorationPort {
  /**
   * First grant for an order (I11-P01). Requires a paid, eligible source
   * Project; creates generation 1 and nothing else — in particular no
   * Project status change and no Finalization side effect.
   */
  firstGrant(input: {
    readonly orderId: string;
    readonly versionId: string;
    readonly expectedGeneration?: number;
  }): Promise<GrantResult>;

  /**
   * Rotate to a fresh generation (I11-P01). The prior credential stops
   * verifying atomically with the new one; concurrent readers of the old
   * generation must observe `CONFLICT`, never a mixed state.
   */
  rotate(input: {
    readonly shareId: string;
    readonly expectedGeneration: number;
  }): Promise<GrantResult>;

  /**
   * Revoke access (I11-P01). Idempotent: replaying a revocation returns the
   * revoked record and writes nothing new.
   */
  revoke(input: {
    readonly shareId: string;
    readonly expectedGeneration: number;
    readonly reason?: string;
  }): Promise<GrantResult>;

  /**
   * Restore a suspended grant under approved policy (I11-P01, CR-S01 §S04).
   * Restoration always issues `generation + 1`; it can never re-activate the
   * credential of a revoked generation, so already-issued secrets of the old
   * generation stay rejected for every later request.
   */
  restore(input: {
    readonly shareId: string;
    readonly expectedGeneration: number;
    readonly reason: string;
  }): Promise<GrantResult>;
}
