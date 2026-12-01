# CR-S03 implementation report

## Baseline and authority

CR-S03 is based on fetched `origin/dev` at `bc811bd97ed844bc906bdf5b932fcbdca5344e` in `D:\Project\Lumical-CR-S03`, on `feature/CR-S03-finalization-intent-replay`. Git ancestry and the files at that commit confirm CR-S01 and CR-S02 are integrated. GitHub reports both PRs merged and had no submitted reviews or human discussion comments. The dated CR-S01 decision matrix records the LEAD's approval of DG-01 Option B. Named independent review remains open. [CR-S01 PR](https://github.com/qhung-13/Lumical/pull/74) · [CR-S02 PR](https://github.com/qhung-13/Lumical/pull/75) · [Decision matrix](../docs/proposals/CR-S01/DECISION_MATRIX.md)

The I08-P05 handoff specifies a single `reviewedProjectVersion` body field, current Owner authentication, Origin and CSRF, and the original `If-Match` and `Idempotency-Key`. Its successful result has six fields. CR-S02 already persisted a scoped `FinalizationIntent` in the same transaction as the version, children, pins and ordinal. Its existing foreign key and immutable permissions preserve historical scope. There is no approved history purge or receipt expiry. [I08-P05](../docs/API_CONTRACT.md#i08-p05--current-preview-review-and-finalization-handoff) · [CR-S02 report](CR-S02-implementation-report.md)

## Implementation

- `CreateFinalization.execute` is exported from the Calendar Projects module for later integration. It runs as a standalone command so its result is available only after commit. The existing Prisma transaction adapter rejects an ambient transaction before the command can return a provisional result.
- Each attempt uses I02 `ActiveAccounts.withActiveAccount` in mutation mode for live session, account state, Origin and CSRF checks. It locks the owned Project through I05 before examining the actor's typed receipt. Project identity is normalized to canonical lowercase UUID text. After syntactic attestation and key validation, the repository looks up the actor's key, then verifies the bound historical version and its Project scope before comparing the request digest.
- Matching history returns the six immutable receipt fields, including the original UTC timestamp. A known receipt with inaccessible or inconsistent scope fails closed without re-creating history. A valid changed request for an owned Project conflicts. A fresh request must match the current saved revision and Working lifecycle. CR-S02 still enforces complete capture and verified pins in the same transaction as the receipt.
- Known serialization or deadlock failures and the precise intent primary-key conflict restart the whole authorized transaction. The limit of three attempts follows existing Project mutation practice. Exhaustion or a failure after the capture callback returned can perform one separate authorized receipt lookup. That lookup never calls capture. An unknown error with no recovered receipt reaches the caller as an error. Recognized unavailable outcomes surface the existing safe 503 error.
- No schema or migration change is needed. The existing CR-S02 conditional intent insert remains in place. The internal CR-S03 path always supplies the digests. Commerce repositories and public controllers/OpenAPI remain outside the change.

## Source and evidence

| Area | Files |
| --- | --- |
| Command and contract | [CreateFinalization](../backend/src/modules/calendar-projects/application/create-finalization.ts), [FinalizationRepository](../backend/src/modules/calendar-projects/application/finalization-repository.ts) |
| Persistence and wiring | [PrismaFinalizationCapture](../backend/src/modules/calendar-projects/infrastructure/prisma-finalization-capture.ts), [PrismaTransactions](../backend/src/platform/database/infrastructure/prisma-transactions.ts), [CalendarProjectsModule](../backend/src/modules/calendar-projects/calendar-projects.module.ts) |
| Unit and application cases | [Command spec](../backend/src/modules/calendar-projects/application/create-finalization.spec.ts), [Database classifier spec](../backend/src/modules/calendar-projects/infrastructure/prisma-finalization-capture.spec.ts) |
| PostgreSQL | [Existing runner](../backend/scripts/test-finalization-capture.mjs), [CR-S03 cases](../backend/test/database/finalization-intent-cases.mjs), [Concurrency evidence](CR-S03-concurrency-test-report.md) |
| Decision ordering and receipt | [Intent and replay matrix](CR-S03-intent-and-replay-matrix.md) |

## Remaining decisions and gates

| Severity | Location and evidence | Effect |
| --- | --- | --- |
| BLOCKER FOR ACTIVATION | CR-S02 Cloudinary risk notes. The LEAD deferred immutable storage investigation until workflow testing. | Synthetic stage evidence is suitable for the disposable tests. Real stage verification, provider readiness and writer activation remain open. |
| BLOCKER FOR INTEGRATION | Reviewed directions are recorded, and both dependency PRs are merged. There is no named independent acceptance evidence for either dependency or CR-S03. | Record LEAD and independent review and the inherited milestone gates before declaring CR-S03 integration-ready. |
| MAJOR | DG-03 and DG-05 leave retained-history access after policy withdrawal, purge/tombstone behavior, quotas and storage budgets open. | **DECISION REQUIRED** for policy-based replay outcomes and admission before production activation. The internal use case never re-creates known but inaccessible history. |
| MAJOR | CR-S04 owns public integration and exact transport mapping. | Confirm the 201 status and historical Location convention, error mapping, and workflow retry behavior in CR-S04. Hosted deployment and rollout/rollback verification remain open. |

`CR-S03 | IN_REVIEW | Intent/replay matrix and concurrency evidence | Independent and inherited integration review, immutable media and policy activation gates | Next: LEAD and teammate review`
