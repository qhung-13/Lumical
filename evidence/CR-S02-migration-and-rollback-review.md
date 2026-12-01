
# CR-S02 migration and rollback review

## Changes and constraints

The migration creates seven tables, a purpose enum, scoped foreign keys, indexes, and trigger protections. It replaces the body of the existing I06 cleanup job trigger function and adds a fence deletion guard. The DDL does not backfill Commerce Orders or change their model. Current Project and Commerce constraints continue to apply. [Migration](../backend/prisma/migrations/20261201000100_shareable_calendar_versions/migration.sql)

| Table or boundary | Enforcement |
| --- | --- |
| Version root | UUID and unique per-Project ordinal. Scoped Project and TemplateRevision provenance. Positive format/revision, equal saved/reviewed revisions, Working source and matching Project year/Template binding. No source revision uniqueness. |
| Sequence | Project-scoped row, monotonic checked allocation, increment and next snapshot in one transaction. Sequence remains at the allocated high-water mark while the Project exists. Project delete can cascade the sequence after there are zero retained versions. |
| Months and dates | Scoped restrictive version FK. Unique Months 1–12 and deferred exact count. PostgreSQL native finite date and captured-year validation. Multiple events on one date remain distinct. |
| Media pins | Restrictive owner/asset and scoped Month FK, one image per position 0–3, and one independent reveal. SHA-256 and captured generation/key, MIME, size, source identity and asset content version. Asset-backed lock checks Ready/current facts and the existing durable purge fence. |
| AR | Scoped root and typed same-version media FKs bind the primary image to position 0, Month and SHA-256, and bind the reveal to its captured content version. The primary media row retains its source content version. Exactly one AR row, prepared bytes up to the current I08 8 MiB bound and a matching database SHA-256. |
| Intent | Typed immutable receipt binding actor/operation/key and request digest to one owned version. No expiry or key reuse policy. |
| Runtime | Schema owner is `lumical_migration`. `lumical_runtime` receives SELECT/INSERT on new history and only the allocator's counter UPDATE privilege. Children and receipts can be added only in the root's capture transaction. No ordinary runtime DELETE, UPDATE, TRUNCATE or down-migration path for retained history. |

## Lock order and race behavior

| Workflow | Order and evidence |
| --- | --- |
| Active account and Project | I02 locks account then session. Capture reapplies the active row gate then takes the same Project lock as edits and delete. A no-op Project version update on capture advances the MVCC version so a waiting Serializable deletion retries and sees retained history. Edit-first yields a stale revision. Delete-first yields unknown Project. |
| I08 publication and confirmation | Both take the Project lock before updating AR evidence. Capture also locks the AR row for share before reading the saved mapping so a racing same-revision publisher cannot leave capture reading a stale artifact pointer. |
| Assets, Jobs and provider | I07 and capture acquire assets in ID order. Cleanup acquires one asset per transaction before the job. A pin advances the asset's MVCC row version and is mutually exclusive with any committed `MEDIA_DELETE` job. A claimed job has a durable fence across provider I/O and uncertain reconciliation. Existing provider I/O stays outside DB transactions. |
| Commit and rollback | Deferred root and allocator checks reject incomplete graphs. Tests observed PostgreSQL lock waits on independent connections. Failures after root, Months, and pins, and just before commit rolled back the full graph and ordinal. |

## Deployment and rollback

1. Deploy the additive schema with the migration role. New table indexes build on empty tables. FK creation and triggers take locks on existing Project, TemplateRevision, Media and job tables. Measure lock acquisition on a representative copy before production and plan for concurrent writers during rollout. Review WAL, backup and retained AR byte growth using the approved DG-05 budget.
2. Deploy the compatible I05 and I06 binaries next. The current backend readiness check requires the expected history tables. An older binary's I05 delete can encounter the new restrictive FK after snapshots exist, which preserves the graph but may surface a generic database failure. Keep compatible Project and cleanup binaries deployed when the writer is enabled.
3. Confirm the normal deployed database login has the `lumical_runtime` grants, lacks ownership and cannot assume a privileged role. Confirm all provider deletion workers honor the database fence. The disposable tests exercised the distinct repository roles, legacy-shaped SQL and the compiled pre-change backend. The pre-change build remained ready with the additive schema, its delete rolled back before it lost current Project children, and its cleanup could neither enqueue nor claim a provider delete for the retained asset. A hosted deployment and provider acceptance remain separate gates.
4. Keep writer activation gated on named review, storage capability and capacity. If application rollback is required, stop the writer, keep the additive schema and I06 fence function, and keep compatible cleanup or pause it. Old cleanup SQL is refused at enqueue or claim for a pinned asset. An older worker already holding a lease blocks a new pin through its durable job. Rollback must preserve that database guarantee.
5. For future authorized purge, first apply the approved access-withdrawal and erasure policies. Use a separate, reviewed role and transaction design that removes scoped dependents in order, considers other owners of any deduplicated generation, verifies every current/history/job reference under the same fence and validates provider and backup handling. Retain sequence numbers and use the independently approved receipt/tombstone policy. This migration contains no purge path.

## Verified migration evidence

- Prisma blank deploy installed all 13 migrations in PostgreSQL 17.11. The schema comparison reported no differences and the database suite verified a second deploy was idempotent.
- Upgrade from the full pre-change migration stack preserved an existing CheckoutIntent, Order, OrderCalendarVersion, Month, Special Date, MediaReference and AR snapshot by row equality. The new tables started empty.
- Disposable `lumical_runtime` direct SQL denied UPDATE, DELETE, TRUNCATE and late graph append. The migration and runtime identities were separate disposable roles. This is repository role evidence, and deployment credentials need the separately required operational confirmation.
- No shared DEV, staging or production database was used. [Test matrix](CR-S02-test-matrix.md)
