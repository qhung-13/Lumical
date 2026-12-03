/**
 * CR-S04 Phase 5 — typed interface port for I11 recipient sharing.
 *
 * Contracts only: this file declares no implementation, no Nest provider, no
 * migration and no route. I11 owns every behaviour below; CR-S04 only records
 * the boundaries this workstream must not cross.
 *
 * Subject (per the I09-R2 baseline): an independent grant serves a
 * `ShareableCalendarVersion` directly — a Version-only subject with no Order,
 * payment or checkout coupling. Legacy Order-bound Commerce sharing keeps its
 * own path and is not modelled here.
 *
 * Invariants this port keeps, independent of pending policy:
 *  - Capturing a Finalization never creates, rotates or restores a grant.
 *  - Version reads carry no grant state; a recipient scope is a separate
 *    authorization path, not an extension of the owner routes.
 *  - Rotation and restore always advance the generation, so a credential of
 *    an older generation stays dead ("revoked grants stay revoked").
 *  - Only opaque one-way values exist at this boundary: no raw secret and no
 *    credential digest is exposed by any record below (DG-04 Option A).
 *
 * Deliberately NOT decided here, because DG-04 leaves them to the I11/I02
 * review: lease TTLs, exact rotate/revoke preconditions, credential-generation
 * policy, and audited restore eligibility.
 */

/** Which retained Version a grant may serve, resolved by the owner side. */
export interface GrantedVersionScope {
  readonly shareId: string;
  readonly versionId: string;
  /** Positive and strictly increasing per grant; rotation invalidates the old one. */
  readonly generation: number;
}

/**
 * Grant record as I11 exposes it to this boundary. The three states mirror
 * the stored `ShareStatus`; restoration timestamps are audit columns, not a
 * policy decision. No credential digest, lease or TTL belongs here.
 */
export interface GrantRecord {
  readonly scope: GrantedVersionScope;
  readonly status: 'ACTIVE' | 'REVOKED' | 'SUSPENDED';
  readonly revokedAt?: string;
  readonly restoredAt?: string;
  readonly restorationReason?: string;
}

/** A grant request rejected before any state change. */
export type GrantRejection =
  | 'NOT_FOUND' // unknown share/version scope
  | 'CONFLICT' // stale generation or an already-active credential
  // Invariant already asserted by I02 ("revoked grants stay revoked"), not a
  // new policy: restore can never re-activate a revoked generation's secret.
  | 'REVOCATION_IS_TERMINAL';

export type GrantResult =
  | { readonly kind: 'GRANTED'; readonly record: GrantRecord }
  | { readonly kind: 'REJECTED'; readonly reason: GrantRejection };

/**
 * The I11 port CR-S04 prepares against. Every method is fail-closed: an
 * unknown scope or a stale generation answers `REJECTED` and changes nothing.
 * I11 implements these; CR-S04 never does, and this ticket ships no
 * implementation of I11.
 */
export interface GrantRestorationPort {
  /**
   * First grant for an eligible source Version (I11-P01, Version-only
   * subject). Creates generation 1 and nothing else — in particular no
   * Project status change and no Finalization side effect. Eligibility
   * itself is an I11/I02 decision under DG-04.
   */
  firstGrant(input: {
    readonly versionId: string;
    readonly expectedGeneration?: number;
  }): Promise<GrantResult>;

  /**
   * Rotate to a fresh generation (I11-P01). The prior credential stops
   * verifying atomically with the new one; concurrent readers of the old
   * generation must observe `CONFLICT`, never a mixed state. Exact rotate
   * preconditions remain an I11/I02 decision under DG-04.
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
  }): Promise<GrantResult>;

  /**
   * Restore a suspended grant under approved policy (I11-P01). Restoration
   * always issues `generation + 1`; it can never re-activate the credential
   * of a revoked generation, so already-issued secrets of the old generation
   * stay rejected for every later request. Audited restore eligibility and
   * any lease TTL remain I11/I02 decisions under DG-04.
   */
  restore(input: {
    readonly shareId: string;
    readonly expectedGeneration: number;
  }): Promise<GrantResult>;
}
