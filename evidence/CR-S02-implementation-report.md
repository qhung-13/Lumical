
# CR-S02 implementation report

## Baseline and authority

- Isolated branch `feature/CR-S02-immutable-finalization-persistence` from fetched `origin/dev` at `383a0e833b1b0a40ac1413a2a780b10de8069aa8` in `D:\Project\Lumical-CR-S02`.
- Git ancestry confirms `22bfde603f41bc585d7d7f5fcc1da54ec6a36444` is included. GitHub reports that PR #74 merged to `dev` on 2026-12-01 with an empty review list and only a deployment-bot discussion comment. The dated design matrix records LEAD approval. Independent CR-S01 and CR-S02 review and implementation acceptance remain open. [PR #74](https://github.com/qhung-13/Lumical/pull/74) · [Decision matrix](../docs/proposals/CR-S01/DECISION_MATRIX.md) · [Review handoff](../docs/proposals/CR-S01/REVIEW_HANDOFF.md)
- Current Project writes authenticate inside the Serializable transaction, lock the owned root, and advance its revision on calendar content changes. I08 preparation publication and mapping confirmation share the root lock and can update AR evidence at the same revision. I05 Project hard delete checks Order history before removing current children. I06 cleanup uses a durable `MEDIA_DELETE` job and the asset row as its fence. The I08 advisory projection filters a missing or owner-removed asset out of its display list, so capture enumerates saved associations directly. [Backend standards](../docs/BACKEND_STANDARDS.md) · [I05](../planning/I05-calendar-project-twelve-months.md) · [I06](../planning/I06-private-media-pipeline.md) · [I08](../planning/I08-preview-and-readiness-and-target-preparation.md)

## Capture and retention

1. A future authenticated mutation caller supplies a trusted active principal, the reviewed revision and Project ETag, and evidence produced by a server-side verifier for each exact immutable generation. The repository rechecks active status, ownership, the locked current revision, and Working state.
2. Read the saved Months and associations before resolving any asset. Check all twelve Month numbers, every saved position, image category and all required byte evidence. Copy saved dates as PostgreSQL civil dates inside the transaction. Zero dates and multiple events on a day are valid.
3. Lock the current AR row before reading the mapping to detect publication or confirmation after the Serializable snapshot began.
4. Lock affected assets in database ID order and verify their current storage identity, version, owner, MIME, size, readiness and absence of a cleanup fence. Independently verified original and retained SHA-256 values must agree. Reuse I08 proof verification for the primary photo, compiler, raster metadata, prepared bytes and mapping. Match the prepared source SHA-256 to the retained source SHA-256 and verify the bound reveal asset and version. The capture contract requires storage staging and byte verification before this transaction.
5. Allocate an ordinal with a transactional upsert. Insert the root, twelve Months, zero or more dates, all media pins, one AR snapshot and optional typed intent receipt. Copy the I08 artifact into bounded, digest-checked PostgreSQL bytes. The current I08 layout has no per-Month style override, so the captured root layout applies to its twelve Month snapshots.
6. Commit the graph after deferred completeness and sequence checks. The receipt can be reconstructed from immutable typed version fields. Replay and retry orchestration belong to CR-S03. The repository is unwired from HTTP and production callers.

The I05 repository checks retained versions under the existing root lock, after the existing Order history check. A version-only deletion is refused with the existing generic `409 CONFLICT` response. The restrictive root FK also applies to older binaries. The current read-side Order-history advisory stays under the published contract. I06 checks Finalization pins during removal, scan, claim, immediately before provider I/O and during outcome reconciliation. Owner removal keeps pinned assets Ready internally while revoking current owner-library access. Cleanup holds one asset lock per candidate and retains job tombstones. [Migration and rollback review](CR-S02-migration-and-rollback-review.md)

## Technical findings

| Severity | Location and evidence | Impact and resolution |
| --- | --- | --- |
| BLOCKER | I06 Cloudinary adapter contract, P04. It describes versioned URLs as cache selectors and records a checksum on the current original. | Production Finalization requires independently retrievable immutable bytes. Keep the writer disabled. LEAD and I06 need to approve a private immutable store or verified copy strategy covering existence, exact-generation reads, SHA-256, upload isolation and staged-copy lifetime. [Cloudinary contract](../backend/src/modules/media/infrastructure/cloudinary-contract.md) |
| BLOCKER | CR-S01 review handoff and PR #74 review list. DG-03 and DG-05 are approved directions with open policy details. | Obtain named independent review. Approve retention, purge authority and replay windows, and measure and approve capacity before activating the affected production behavior. |
| MAJOR | I05 published deletion contract and CR-S01 DG-02. The published preflight describes Order history and the proposed retained-versions error remains under review. | A client can see the same deletion advisory it previously saw and receive generic 409 if retained versions exist. Request a reviewed additive API and UI contract before publishing a specific code or advisory. |
| MAJOR | I08 readiness projection uses `flatMap` to omit missing media facts. | Advisory readiness can differ from strict eligibility. Capture checks every raw association and fails closed. Reconcile advisory wording and public eligibility in the appropriate follow-on review. |
| MAJOR | I06 uses a database deletion fence, while the provider deletes outside the database. | Keep the upgraded trigger through application rollback and disallow any external cleanup writer that bypasses the fence. The compiled baseline passed disposable compatibility checks. Verify deployed runtime/migration credentials and rehearse operational rollout and provider behavior before writer activation. |

## PR risk notes

**BLOCKER FOR ACTIVATION — Cloudinary immutable media retrieval.** The LEAD deferred investigation until workflow integration testing. An exact-generation retrieval or verified-copy strategy still needs approval and implementation. Capture fails closed when immutable evidence is missing or unverifiable, and the public Finalization writer remains unwired. The persistence candidate can be committed and pushed for review while this activation gate remains open.

DG-03 retention and purge policy, DG-05 numeric capacity and storage limits, named independent review, deployed role and rollback verification, and the remaining I05/I06 integration and contract gates are open.

## Files changed

| Area | Files |
| --- | --- |
| Prisma and DB role behavior | `backend/prisma/schema.prisma`, `backend/prisma/migrations/20261201000100_shareable_calendar_versions/migration.sql`, `backend/src/platform/database/infrastructure/prisma-database.ts` |
| Projects and Finalization | `backend/src/modules/calendar-projects/application/project-contracts.ts`, `backend/src/modules/calendar-projects/application/project-owner.ts`, `backend/src/modules/calendar-projects/domain/finalization-capture.ts`, `backend/src/modules/calendar-projects/infrastructure/prisma-finalization-capture.ts`, `backend/src/modules/calendar-projects/infrastructure/prisma-project.ts`, `backend/src/modules/calendar-projects/infrastructure/prisma-readiness.ts` |
| Media cleanup | `backend/src/modules/media/application/media-cleanup.ts`, `backend/src/modules/media/infrastructure/prisma-media-cleanup.ts` |
| Tests | `backend/package.json`, `backend/scripts/test-database.mjs`, `backend/scripts/test-finalization-capture.mjs`, `backend/src/modules/calendar-projects/domain/finalization-capture.spec.ts`, `backend/src/modules/media/infrastructure/prisma-media-cleanup.spec.ts` |
| Evidence | `evidence/CR-S02-implementation-report.md`, `evidence/CR-S02-migration-and-rollback-review.md`, `evidence/CR-S02-test-matrix.md` |

## Task ledger

| Task | Status | Evidence | Blocker | Next action |
| --- | --- | --- | --- | --- |
| CR-S02 | IN_REVIEW | [Migration and rollback](CR-S02-migration-and-rollback-review.md) and [test matrix](CR-S02-test-matrix.md) | Immutable provider-generation strategy, named independent acceptance, DG-03/DG-05 and deployment gates | Review PostgreSQL and lifecycle changes with LEAD, I05, I06 and an independent reviewer. Keep writer activation gated. |
