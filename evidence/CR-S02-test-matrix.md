
# CR-S02 test matrix

## Environment

Windows, Node `24.21.0`, pnpm `11.22.0`, Prisma `7.10.0`, and Docker-managed PostgreSQL `17.11-bookworm`. Database suites use fresh disposable, labelled containers and the repository's distinct `lumical_runtime` and `lumical_migration` logins. CR-S02 pin fixtures use synthetic verified-stage facts. The separate I08 suite compiles synthetic images with the real MindAR adapter and exercises protected retrieval. Evidence is limited to those environments.

## Executed checks

| Status | Command and working directory | Evidence |
| --- | --- | --- |
| PASS | Worktree root — `pnpm.cmd --dir backend build` | Prisma client generation and Nest build completed. |
| PASS | `backend` — `pnpm.cmd typecheck` and `pnpm.cmd db:validate` | TypeScript and Prisma schema validation completed. |
| PASS | Worktree root — `pnpm.cmd --dir backend lint` | ESLint completed. |
| PASS | `backend` — `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand` | 36 suites and 530 tests. Includes exact Month cardinality, image positions, missing personal image, owner scope, stale/deleted assets and original/retained digest mismatch. |
| PASS | `backend` — `node --test scripts/media-privacy-gates.test.mjs` | Four tests. |
| PASS | Worktree root — `pnpm.cmd --dir backend test:e2e --runInBand` | Seven HTTP/Supertest checks. |
| PASS | Worktree root — `pnpm.cmd contract:check` | Backend OpenAPI matched the checked-in artifact and frontend generated types matched OpenAPI. |
| PASS | `backend` — `node scripts/test-database.mjs` | Blank install, idempotent deploy, Prisma schema diff, upgrade, least privilege, immutable Commerce history, and checkout race. |
| PASS | `backend` — `node scripts/test-identity.mjs`, `node scripts/test-template-admin.mjs`, `node scripts/test-project-creation.mjs`, `node scripts/test-project-rest.mjs` | Active-account/session, Template revision, I05 create/read/delete/archive/restore and existing Order priority regressions. |
| PASS | `backend` — `node scripts/test-project-personalization.mjs`, `node scripts/test-project-readiness.mjs`, `node scripts/test-media-upload.mjs`, `node scripts/test-media-cleanup.mjs` | I07 edit and AR handoff, I08 repository/worker, and I06 API, scanner, claim, retries, cleanup, and worker CLI. |
| PASS | `backend` — `node scripts/accept-i08-p06.mjs` | 8/8 automated cases, including real MindAR compile, protected read and stale-publication prevention. V08 partially verified, V12 automated pass, V10 and T16/T17 require separate human/device evidence. |
| PASS | `backend` — `node scripts/test-finalization-capture.mjs` | CR-S02 graph, constraints, rollback, concurrency, role safety and pre-change Commerce upgrade. |

The full `pnpm.cmd --dir backend test:db` task passed with the compiled pre-change backend enabled. The final targeted rerun passed the focused suite and I06 worker after the bounded-batch change. For mixed-version qualification, set `CR_S02_LEGACY_DIST` to the compiled `backend/dist` of baseline `383a0e833b1b0a40ac1413a2a780b10de8069aa8` before invoking the suite.

## Focused PostgreSQL cases

| Area | Verified behavior |
| --- | --- |
| Atomic capture | Twelve Months, four displayed assets plus a separate reveal, zero Dates, captured Template/style, digest-checked artifact bytes and successful intent. Injection after root, after children, after pins and before commit rolled back every row and number. A duplicate durable intent also rolled back before consuming the next ordinal. |
| Strict input | Wrong owner, stale review/ETag, stale preparation, Pending and missing secondary asset, absent retained generation, and mismatch between prepared source and retained source fail closed. |
| Concurrency | Real independent connections wait on the expected lock via `pg_blocking_pids`. Edit-first, delete-first, capture-first delete, disable-first and a conflicting same-revision AR change give the expected rejection. Independent same-revision captures get distinct IDs and ordinals. PostgreSQL reported zero deadlocks. A Project with both kinds of history returns the existing Order conflict first. |
| Media fencing | Legacy-shaped job acquisition and pin are mutually exclusive in both lock orders. A stale claim cannot reach provider work, the active fence blocks a new pin, uncertain deletion reconciliation preserves the fence, and the scanner skips an unavailable asset that still has a retained pin. |
| SQL invariants | Date validity and captured year, same-day leap-date duplicates, asset reuse across Months, unsupported Month/position, duplicate display position, cross-owner media, typed reveal binding, and rejection of an incomplete committed root. |
| Immutability and history | The runtime login is denied UPDATE, DELETE and TRUNCATE on all six history tables, and cannot append to a committed graph. Restrictive parent FKs protect retained history. Project title, Month caption, Template status, current artifact removal and owner-library removal leave captured history byte-for-byte consistent. |
| Mixed-version build | The actual baseline runtime stayed ready and its Project repository and cleanup worker could not delete retained history or enqueue or claim a provider deletion. |
| Upgrade | Applied the complete pre-change schema, seeded CheckoutIntent, Order and all Order snapshot child kinds, deployed the current migration via Prisma, then compared exact rows. |

## Remaining gates

| Status | Check | Reason |
| --- | --- | --- |
| BLOCKED | Live production provider acceptance and independent immutable-byte retrieval | Current Cloudinary adapter has no exact immutable generation retrieval contract. A reviewed staging/retention strategy and its writer isolation are required. |
| BLOCKED | Independent acceptance, production quotas, and authorized retention/purge/replay policy | Named independent review, DG-03 and DG-05 decisions are pending. |
| NOT RUN | Hosted deployment, production role/lock measurement and operational rollback rehearsal | This task only used isolated builds and disposable PostgreSQL. |
| NOT RUN | Real-device AR scans and named I08 independent reproduction | The existing I08 human and device gates require a reviewer and a real mobile camera session. |

Earlier focused runs caught two test-fixture defects. The shared transaction adapter joined two calls within the same async context until the race harness used independent adapters, and the legacy cleanup fixture had to revoke the asset in the same transaction before creating its durable fence. The corrected runs exercised PostgreSQL locks and real role checks.
